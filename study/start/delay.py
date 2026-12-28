"""Independent timing boundaries, both serial orders, and replay checks."""
from pathlib import Path
import sys
from itertools import product
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'team'))
from handler import initial,apply,risk
def expected(s):
    ready,firm,due,arrival,d=s['plan']
    locked=sum(x[0] for x in s['desks'])+sum(s['held'])
    done={(0,0):840}
    for p,t in product(range(5),range(4)):
        if p or t:
            done[p,t]=min(done.get((p-1,t),9999),max(arrival,done.get((p,t-1),9999)))+d
    schedule=[(time,ready-locked+min(k)*60) for k,time in done.items()]
    return max(0,firm-max(q for t,q in schedule if t<=due)),min((t for t,q in schedule if t<=1020 and q>=firm),default=None)
count=0
for arrival,d,due,firm,locked in product([840,865,890,891,925,960],[5,11,20,30],[880,915,930,931,1020],[100,180,210,310],[0,1,30,58,60,110]):
    s=initial([120,firm,due,arrival,d])
    s['held'][0]=locked//2
    s['desks'][1][0]=locked-locked//2
    assert risk(s)==expected(s),(s,risk(s),expected(s))
    count+=1
print(count,'timing boundaries')
for pickup_first in [False,True]:
    s=initial([120,180,930,890,20])
    def check(e,want):
        reply=apply(s,e)
        assert reply['status']==want,(e,reply)
        assert risk(s)==expected(s)
        return reply
    check([1,0,1,0,60,0],'ok')
    check([2,1,2,0,60,60],'ok')
    actions=[[3,2,12,1,891,0],[4,2,3,0,0,0]]
    if pickup_first:actions.reverse()
    check(actions[0],'ok')
    check(actions[1],'stale')
    if pickup_first:check([5,3,12,1,891,0],'ok')
    rev=s['rev']
    assert risk(s)==(60,931)
    check([6,rev,1,1,1,0],'risk')
    check([7,rev,3,0,0,0],'risk')
    check([8,rev,13,1,931,0],'invalid')
    check([9,rev,13,1,932,1],'invalid')
    check([10,rev,13,1,931,1],'ok')
    check([10,rev,13,1,931,1],'repeat')
    check([11,rev+1,3,0,0,0],'invalid' if pickup_first else 'ok')
    assert s['desks'][0][3]==60 and risk(s)[0]==0
print('Both serial orders passed, including stale, unconfirmed, wrong-time and duplicate events')
