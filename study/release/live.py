"""Opt-in live test against a separate deployed stack. Six rooms, 30 requests."""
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
        return [v['status'],v['rev'],v['available'],v['held'][0],v['desks'][0][3]]
    assert event([1,0,1,0,60,0])==['ok',1,0,0,0]
    assert event([2,1,2,0,60,60])==['ok',2,0,0,0]
    wait=threading.Barrier(2)
    def race(e):
        wait.wait(10)
        return event(e)
    change=[4,2,8,0,0,60] if idx%2 else [4,2,8,0,58,1]
    actions=[[3,2,3,0,0,0],change]
    if idx in [1,2,5]:actions.reverse()
    with ThreadPoolExecutor(2) as pool:
        both=list(pool.map(race,actions))
    print(idx,'cancel' if idx%2 else 'reduce',both,flush=True)
    assert sorted(v[0] for v in both)==['ok','stale']
    assert both[0][1:]==both[1][1:]
    assert both[0][1:]==([3,0,0,60] if actions[0 if both[0][0]=='ok' else 1][2]==3 else ([3,60,0,0] if idx%2 else [3,1,1,0]))
for i in range(1,7):test(i)
