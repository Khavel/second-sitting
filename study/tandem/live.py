from urllib.request import Request,urlopen
from concurrent.futures import ThreadPoolExecutor
import os
import json,threading
endpoint=os.environ['TEAM_TEST_URL']
origin=os.environ['TEAM_TEST_ORIGIN']
def post(data):
    req=Request(endpoint,data=json.dumps(data).encode(),headers={'Origin':origin,'Content-Type':'application/json','x-shift-consent':'team'})
    return json.load(urlopen(req,timeout=18))
def test(idx,plan):
    r=post(dict(plan=plan))
    assert r['status']=='created'
    room=r['room']
    wait=threading.Barrier(2)
    def event(*ev):
        return post(dict(room=room,event=list(ev)))
    def race(side):
        wait.wait(10)
        return event(1+side,0,1,side,60,0)
    with ThreadPoolExecutor(2) as pool:
        both=list(pool.map(race,[0,1]))
    report=[[v['status'],v['rev'],v['available']] for v in both]
    print(idx,report,flush=True)
    assert sorted(v[0] for v in report)==['ok','stale']
    who=next(i for i,v in enumerate(both) if v['status']=='ok')
    remain=0 if plan[1]==180 else 30
    assert all(v[1:]==[1,remain] for v in report)
    if idx==1:
        checks=[('repeat',[1+who,0,1,who,60,0]),('hold',[3,1,1,1-who,60,0]),('ok',[4,1,2,who,60,58]),('short',[5,2,3,who,0,0]),('ok',[6,2,2,who,60,60]),('ok',[7,3,3,who,0,0]),('repeat',[7,3,3,who,0,0]),('ok',[8,4,4,who,59,60]),('invalid',[9,5,4,who,58,60]),('ok',[10,5,4,who,60,60])]
        for expect,e in checks:
            d=event(*e)
            print(d['status'],d['rev'],d['desks'][who],flush=True)
            assert d['status']==expect
    if idx==2:
        assert event(3,1,1,1-who,30,0)['status']=='ok'
        print('Partial reservation accepted')
for i in range(1,7):
    test(i,[120,180,930,890,20] if i%2 else [120,210,930,855,10])
