"""Opt-in live pickup vs delay. Three rooms, at most 24 requests."""
from urllib.request import Request,urlopen
from concurrent.futures import ThreadPoolExecutor
import json,threading,os
def post(data):
    req=Request(os.environ['TEAM_TEST_URL'],data=json.dumps(data).encode(),headers={'Origin':os.environ['TEAM_TEST_ORIGIN'],'Content-Type':'application/json','x-shift-consent':'team'})
    return json.load(urlopen(req,timeout=18))
def test(idx):
    room=post(dict(plan=[120,180,930,890,20]))['room']
    def event(e):
        v=post(dict(room=room,event=e))
        return [v['status'],v['rev'],v['shortage'],v['remedy'],v['desks'][0][3]]
    assert event([1,0,1,0,60,0])[0]=='ok'
    assert event([2,1,2,0,60,60])[0]=='ok'
    wait=threading.Barrier(2)
    def race(e):
        wait.wait(10)
        return event(e)
    actions=[[3,2,3,0,0,0],[4,2,12,1,891,0]]
    if idx%2:actions.reverse()
    with ThreadPoolExecutor(2) as pool:
        both=list(pool.map(race,actions))
    assert sorted(x[0] for x in both)==['ok','stale'] and both[0][1:]==both[1][1:]
    print(idx,'ops',[e[2] for e in actions],both)
    rev=3
    if both[0][4]:
        assert event([5,3,12,1,891,0])==['ok',4,60,931,60]
        rev=4
    else:
        assert event([6,3,3,0,0,0])==['risk',3,60,931,0]
    assert event([7,rev,13,1,931,1])[:4]==['ok',rev+1,0,None]
    if not both[0][4]:
        assert event([8,rev+1,3,0,0,0])[-1]==60
    final=event([0,0,0,0,0,0])
    assert final==['read',5,0,None,60]
    print('After consent',final)
for i in range(1,4):test(i)
