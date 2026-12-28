"""Generate and cross-check handovers with the two released implementations."""
from pathlib import Path
from random import Random
import sys, subprocess, json, hashlib
here=Path(__file__).resolve().parent
rel=here.parent/'release'
sys.path[:0]=[str(rel),str(here.parents[1]/'team')]
from oracle import replay,capacity
from handler import initial,apply
from generate import draw
def node(script,rows):
    return json.loads(subprocess.check_output(['node',str(script)],input=json.dumps(rows).encode()))
def write(name,data):
    if not isinstance(data,str): data=json.dumps(data,ensure_ascii=False,indent=1)
    (here/name).write_bytes((data.strip()+'\n').encode())
rng=Random(63725)
def case(g,k):
    while True:
        plan,cap=draw(rng,rng.randrange(1,4))
        if cap>=65: break
    n=rng.randint(39,cap-8)
    d=rng.randrange(2)
    ev=[]
    def add(op,a=0,b=0):ev.append([rng.randrange(10000,99999),len(ev),op,d,a,b])
    add(1,n)
    cut=rng.randrange(12,28)
    back=rng.randint(1,cut-5)
    add(2,n-rng.randint(1,11),n-rng.randint(1,10))
    if k==0:
        add(2,n-rng.randint(1,8),n-rng.randint(1,12))
        note='Driver says all bags were complete before the recount.'
    elif k==1:
        add(2,n-cut,n)
        add(8,n-cut,back)
        add(3)
        p,t=n-cut-rng.randint(2,8),n-cut-rng.randint(1,9)
        add(4,p-2,t-1)
        add(4,p,t)
        note='The first return slip was left on the counter. Someone suggests adding both slips.'
    elif k==2:
        add(8,0,back)
        add(9,rng.randint(2,n-back-3))
        note='The original group cancelled. A colleague thinks every pair is now available.'
    else:
        add(8,n-cut,back)
        add(3)
        note='Connection lost after this copy. A second device may have changed the shift. No live confirmation.'
    c=dict(plan=plan,events=ev,request=n,desk=d,kind=['packing','returns','cancel','offline'][k],note=note)
    s=replay(c)[-1]
    c['want']=s['available']+([0,2,-3,1,-1,3][(g+2*k)%6])
    c['pair']=g*4+k+1
    return c
cases=[case(g,k) for g in range(6) for k in range(4)]
plans=node(rel/'bridge.mjs',cases)
books=node(rel/'sheet.cjs',cases)
states=[]
for c,plan,book in zip(cases,plans,books,strict=True):
    assert plan[:6]==c['plan']+[c['request']]
    room=initial(plan[:5])
    expected=replay(c)
    assert book==expected
    for e,w in zip(c['events'],expected,strict=True):
        s=apply(room,e)
        assert s['status']=='ok' and all(s[key]==v for key,v in w.items())
    states.append(s)
app=node(here/'render.cjs',states)
def worksheet(c,w):
    r=w[-1]
    a,b,u,v,t=c['plan']
    lines=[f"Opening {a} | Firm {b} | Due {u} | Arrival {v} | Min per crate {t} | Revision {r['rev']} | Free pairs {r['available']}",
        'Desk | Reserved | Packed plates | Packed cups | Issued pairs | Back plates | Back cups | Held pairs']
    for i,d in enumerate(r['desks']):lines.append(' | '.join(map(str,['AB'[i],*d,r['held'][i]])))
    names={1:'reserve',2:'pack plates/cups',3:'issue',4:'back so far plates/cups',8:'keep/verified spare',9:'release verified'}
    lines.append('Accepted IDs in order: '+'; '.join(f"{key} desk {'AB'[i]} {names[op]} {a}/{b}" for key,rev,op,i,a,b in c['events']))
    return '\n'.join(lines)
instruction="""You have just taken over without warning. The outgoing volunteer is unavailable. Each case is independent. A set is one plate plus one cup (tumbler). Notes are hearsay. Use only confirmed records. Free figures already protect other bookings. Do not count unverified stock or returns as free. A cancellation can leave holds. Packing and returns are cumulative snapshots, never add successive counts. Use the record exactly as shown. No additional actions have been taken by you.

For the other desk's new all-or-nothing request, answer YES if it can be reserved, NO if too large, REFRESH if current confirmation is missing. For every case report these four numbers from the last confirmed record even if disconnected: free pairs before the new request, total pairs held for verification, plates missing and cups missing at the original desk. Before pickup, missing means reserved minus packed. After pickup, it means issued minus cumulative returns. If cancelled report zero missing separately from holds. Do not count held pairs as pieces owed.

Answer one CSV line per case, no headings: ID,decision,free,held,missingPlates,missingCups,subtractions,help. Subtractions is how many missing-piece totals you derived by subtracting instead of reading directly (0 to 2). Help is 1 if you would ask another person for clarification or 0 otherwise. A refresh alone is not asking a person. No explanations."""
packets=[[] for _ in range(6)]
for j,c in enumerate(cases):
    g,k=divmod(j,4)
    for fmt,v,idx in [('desk',app[j],g),('sheet',worksheet(c,books[j]),(g+[1,3,5,2][k])%6)]:
        line=f"Original desk {'AB'[c['desk']]}. Other desk wants {c['want']} complete sets. {c['note']}"
        if k!=3:line+=' Current confirmed record follows.'
        packets[idx].append((fmt,j,line+'\n'+v))
order={}
initials=['desk']*3+['sheet']*3
rng.shuffle(initials)
for i,packet in enumerate(packets):
    rng.shuffle(packet)
    first=next(j for j,x in enumerate(packet) if x[0]==initials[i])
    packet[0],packet[first]=packet[first],packet[0]
    assert len(set(j for _,j,_ in packet))==8
    lines=[instruction]
    for q,(fmt,j,msg) in enumerate(packet):
        code='FJKMPW'[i]+str(q+1)
        order[code]=[fmt,j+1]
        lines.append(code+' | '+msg)
    write('FJKMPW'[i]+'.txt','\n\n'.join(lines))
write('cases.json',cases)
write('order.json',order)
paths=['make.py','score.py','Protocol.md','render.cjs','cases.json','order.json',*[x+'.txt' for x in 'FJKMPW'],'../release/sheet.cjs','../release/Prepared.xlsx','../release/generate.py','../release/oracle.py','../release/bridge.mjs','../../src/team.mjs','../../team/handler.py','../../src/bridge.mjs']
write('freeze.sha256','\n'.join(hashlib.sha256((here/p).read_bytes()).hexdigest()+'  '+p for p in paths))
print(len(order),'handovers checked against both tools and independent reference')
