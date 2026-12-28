"""Reproduce the second round with Python 3.12. Uses no operator or product metadata to decide feasibility."""
import hashlib, json, statistics, csv, sys
from pathlib import Path
from itertools import permutations
sys.dont_write_bytecode=True
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root.parent))
from trial import mark,run
def read(n):return json.loads((root/(n+'.json')).read_text(encoding='utf-8'))
cases=read('../shifts')
original=read('../allocation')
mapping=read('allocation')
packets=read('packets')
policies=read('policies')
def margin(c,q):
    a,b=c['count']
    t=c['restart']
    for k in q:
        n,d,r=c['jobs'][k]
        t=max(t,r)+d
        if k.startswith('P'):a+=n
        else:b+=n
        if min(a,b)>=c['need']:return c['due']-t
    return -10000
def swaps(c,q):
    ids=list(c['jobs'])
    ix=[ids.index(k) for k in q]
    return sum(x>y for i,x in enumerate(ix) for y in ix[i+1:])
def stats(rows):
    return (len(rows),statistics.median(rows),rows.count(0))
def write(file,rows):
    fields=list(rows[0])
    with (root/file).open('w',newline='',encoding='utf-8') as f:
        out=csv.DictWriter(f,fieldnames=fields,lineterminator='\n')
        out.writeheader()
        out.writerows(rows)
assert set(mapping.values())==set(original)
for label,old in mapping.items():
    text=packets[label]
    assert text.count('Decision support:')==3*original[old]['aid']
    start=read('../packets')[old].replace(old,label)
    for j in (1,2,3):
        prefix=lambda s:s.split(f'{j}. Restart ')[1].split('Decision support:')[0].split('\n\n')[0].strip()
        assert prefix(text)==prefix(start)
policy=[]
for i,c in enumerate(cases):
    valid=[(m,swaps(c,q)) for q in permutations(c['jobs']) if (m:=margin(c,q))>=0]
    f,e=policies[i]['few'],policies[i]['early']
    if not valid:
        assert not f and not e
        continue
    for p in (f,e):
        assert sorted(p['ids'])==sorted(c['jobs']) and margin(c,p['ids'])==c['due']-p['ready']
        assert swaps(c,p['ids'])==p['swaps']
    assert f['swaps']==min(x[1] for x in valid)
    assert e['ready']==c['due']-max(x[0] for x in valid)
    policy.append(dict(case=i+1,few=c['due']-f['ready'],early=c['due']-e['ready'],extraSwaps=e['swaps']-f['swaps']))
print('Fewest changes, most time (n, median, zero)',*[stats([x[k] for x in policy]) for k in ('few','early')])
if '--policies' in sys.argv:sys.exit()
for row in (root/'freeze.sha256').read_text().splitlines():
    digest,name=row.split()
    data=(root/name).read_bytes().replace(b'\r\n',b'\n')
    assert hashlib.sha256(data).hexdigest()==digest,name
answers=read('answers')
assert sorted(answers)==sorted(mapping)
calls=list(csv.DictReader((root/'calls.csv').open()))
for x in calls:
    c=cases[original[mapping[x['packet']]]['cases'][int(x['task'])-1]]
    assert sorted(x['order'])==list('1234567')
    assert run(c,[list(c['jobs'])[int(k)-1] for k in x['order']])==(int(x['plates']),int(x['tumblers']))
scores=[]
for label,lines in answers.items():
    cfg=original[mapping[label]]
    assert len(lines)==3
    for j,(i,line) in enumerate(zip(cfg['cases'],lines),1):
        c=cases[i]
        n,ok,exact,unsafe,missed,bad,invalid=mark(c,line)
        tries=[v for v in calls if v['packet']==label and int(v['task'])==j]
        decision,sequence,*_=line.split()
        room=choice=''
        if decision=='KEEP' and ok:
            q=[list(c['jobs'])[int(k)-1] for k in sequence]
            room=margin(c,q)
            choices=[k for k in ('few','early') if q==policies[i][k]['ids']]
            choice='+'.join(choices) or 'other'
        scores.append(dict(case=i+1,packet=label,aid=cfg['aid'],answer=line,correct=ok,exact=exact,unsafe=unsafe,missed=missed,
            badStock=bad,invalid=invalid,unverified=int(decision=='KEEP' and not any(x['order']==sequence for x in tries)),
            trials=len(tries),failed=sum(min(int(x['plates']),int(x['tumblers']))<c['need'] for x in tries),minutesSpare=room,orderMatch=choice))
write('scores.csv',sorted(scores,key=lambda r:(r['case'],r['aid'])))
write('options.csv',policy)
by=[]
for a in [0,1]:
    group=[r for r in scores if r['aid']==a]
    assert len(group)==24
    print('aid',a,{k:sum(r[k] for r in group) for k in list(group[0])[4:-2]},'median trials',statistics.median(r['trials'] for r in group))
    by.append({r['case']:r['minutesSpare'] for r in group if r['minutesSpare']!=''})
    print('n median zero',stats(list(by[-1].values())))
pairs=[by[1][k]-by[0][k] for k in by[0].keys() & by[1].keys()]
print('assisted earlier / tied / later',sum(x>0 for x in pairs),pairs.count(0),sum(x<0 for x in pairs))
