"""Deterministic stratified sample. One pickup, five crates, two uncertain records."""
from itertools import permutations
from random import Random
from pathlib import Path
import json
root=Path(__file__).parent
def sheet(s,choice=-1,loss=None):
    now,a,b,q,orders,jobs,ids=s['sheet']
    minute=now+(s['cost'] if choice!=-1 else 0)
    out=[row.copy() for row in jobs]
    for j in out:j[3]=max(j[3],minute)
    for k,index in enumerate(s['flags']):
        out[index][2]+=loss if choice==k else s['bounds'][k]
    return [minute,a,b,q,orders,out,ids]
def capacity(data,seq):
    time,a,b,q,orders,jobs,_=data
    due,p,t=orders[0]
    stock=[a,b]
    for i in seq:
        kind,n,h,at,d=jobs[i]
        time=max(time,at)+d
        if time>due:break
        stock[kind]+=n-h
    return max(-1,min(q,a,b,stock[0]-p,stock[1]-t))
def best(data):
    return max(capacity(data,seq) for seq in permutations(range(5)))
def values(s):
    return [best(sheet(s)),best(sheet(s,0,s['bounds'][0])),best(sheet(s,0,0)),best(sheet(s,1,0))]
def draw():
    rng=Random(6202801)
    groups=[[] for _ in range(4)]
    for _ in range(5000):
        a,b=[rng.randint(65,110) for _ in range(2)]
        jobs=[[k,rng.randint(30,75),rng.randint(0,5),780+rng.randint(0,24),rng.randint(10,18)] for k in [0,1,0,1,rng.randrange(2)]]
        order=[780+rng.randint(46,72),a+rng.randint(14,48),b+rng.randint(14,48)]
        s=dict(sheet=[780,a,b,rng.randint(32,64),[order],jobs,list(range(5))],flags=rng.sample(range(5),2),
               bounds=[rng.choice([4,7,9,12]) for _ in range(2)],cost=rng.choice([3,5,8,10]))
        x,y,u,v=values(s)
        if min(x,y)<1:continue
        group=0 if y<x else 1 if max(u,v)<=x else 2 if u>v else 3 if u<v else None
        if group is not None and len(groups[group])<4:groups[group].append(s)
        if all(len(g)==4 for g in groups):break
    assert all(len(g)==4 for g in groups)
    cases=[s for g in groups for s in g]
    rng.shuffle(cases)
    hidden=Random(821384)
    keys=[[hidden.choice([0,0,1,h//2,h]) for h in s['bounds']] for s in cases]
    return cases,keys
if __name__=='__main__':
    cases,keys=draw()
    for name,obj in [('cases',cases),('sealed',keys)]:
        print(name,len(obj))
        (root/(name+'.json')).write_bytes((json.dumps(obj,indent=1)+'\n').encode())
