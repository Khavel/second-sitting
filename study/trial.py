"""Only Python stdlib. Generate the fixed sample or grade responses without condition labels."""
from pathlib import Path
from itertools import permutations
import csv, json, random, sys
root=Path(__file__).resolve().parent
def run(c,q,original=False):
    a,b=c["expected" if original else "count"]
    t=c["start" if original else "restart"]
    for k in q:
        n,d,r=c["jobs"][k]
        t=max(t,r)+d
        if t>c["due"]: break
        if k[0]=="P": a+=n
        else:b+=n
    return (a,b)
def fits(c,q):return min(run(c,q))>=c["need"]
def draw():
    r=random.Random(301278)
    bins=[[],[]]
    while min(map(len,bins))<12:
        start=r.randrange(660,970,5)
        ids=r.sample("P2 P3 P4 P5 T1 T2 T3".split(),7)
        jobs={x:[r.randrange(25,81,5),r.randrange(8,21),start+r.randrange(0,39)] for x in ids}
        stock=[r.randrange(50,151,5),r.randrange(40,131,5)]
        c=dict(start=start,restart=start+r.randrange(1,10),issued=r.randrange(20,66,5),expected=stock,jobs=jobs,due=start+r.randrange(50,96))
        a,b=run(c,ids,True)
        need=c["need"]=min(a,b)-r.randrange(0,5)
        if need<=max(stock)+30:continue
        physical=c["count"]=stock.copy()
        physical[int(b<=a)]-=r.randrange(5,26)
        if fits(c,ids):continue
        if any(physical[i]+sum(j[0] for k,j in jobs.items() if k[0]==t)<need for i,t in enumerate('PT')):continue
        count=sum(fits(c,x) for x in permutations(ids))
        if count>252:continue
        bucket=bins[int(count>0)]
        if len(bucket)<12:bucket.append(c)
    cases=sum(bins,[])
    r.shuffle(cases)
    packets=[[(n+j)%24 for j in range(3)] for n in range(0,24,3)]
    allocation=[(i,arm) for i in range(8) for arm in [0,1]]
    r.shuffle(allocation)
    return cases,{f'Q{i+1:02}':dict(cases=packets[x],aid=a) for i,(x,a) in enumerate(allocation)}
def mark(c,line):
    possible=sum(fits(c,q) for q in permutations(c['jobs']))
    try:
        decision,sequence,a,b=line.strip().split()
        q=[list(c['jobs'])[int(i)-1] for i in sequence]
        if sorted(sequence)!=list('1234567') or decision not in ('KEEP','HOLD'):raise ValueError
        unsafe=decision=='KEEP' and not fits(c,q)
        missed=decision=='HOLD' and possible>0
        correct=not unsafe and not missed
        balance=run(c,q)==(int(a),int(b))
        exact=correct and balance and (decision=='KEEP' or sequence=='1234567')
        return [possible,int(correct),int(exact),int(unsafe),int(missed),int(not balance),0]
    except (ValueError,IndexError):
        return [possible,0,0,0,0,0,1]
def write(name,data):
    (root/name).write_text(json.dumps(data,indent=2)+'\n',encoding='utf-8',newline='\n')
if __name__=="__main__":
    cases,allocation=draw()
    if '--draw' in sys.argv:
        write('shifts.json',cases)
        write('allocation.json',allocation)
    else:
        assert cases==json.loads((root/'shifts.json').read_text())
        assert allocation==json.loads((root/'allocation.json').read_text())
        answers=json.loads((root/'answers.json').read_text())
        assert sorted(answers)==sorted(allocation)
        calls=list(csv.DictReader((root/'calls.csv').open()))
        for call in calls:
            i=allocation[call['packet']]['cases'][int(call['task'])-1]
            c=cases[i]
            q=[list(c['jobs'])[int(k)-1] for k in call['order']]
            assert run(c,q)==(int(call['plates']),int(call['tumblers']))
        rows=[]
        for packet,spec in allocation.items():
            assert len(answers[packet])==3
            for j,i in enumerate(spec['cases']):
                line=answers[packet][j]
                grade=mark(cases[i],line)
                extra=[x for x in calls if x['packet']==packet and int(x['task'])==j+1]
                rows.append([i+1,packet,spec['aid'],line,*grade,len(extra),sum(min(int(x['plates']),int(x['tumblers']))<cases[i]['need'] for x in extra)])
        header='case packet aid answer feasible correct exact unsafe missed badStock invalid calls failedTrials'.split()
        with (root/'scores.csv').open('w',newline='') as f:
            w=csv.writer(f,lineterminator='\n')
            w.writerow(header)
            w.writerows(sorted(rows))
        for a in range(2):
            subset=[r for r in rows if r[2]==a]
            print('aid',a,{k:sum(r[j] for r in subset) for j,k in enumerate(header) if j>=5})
