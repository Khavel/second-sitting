"""Score immutable response logs against a separately implemented reference."""
import csv, io, sys, json, hashlib
from pathlib import Path
from collections import Counter
from oracle import replay,capacity
root=Path(__file__).parent
for manifest in ['initial.sha256','freeze.sha256']:
    for line in (root/manifest).read_text().splitlines():
        h,f=line.split()
        if manifest.startswith('initial') and f=='../../src/bridge.mjs': f='initial-bridge.txt'
        assert hashlib.sha256((root/f).read_bytes()).hexdigest()==h,f
cases=json.loads((root/'cases.json').read_bytes())
logs=sum([json.loads((root/f'block{i}.json').read_bytes()) for i in [1,2,3]],[])
assert len(cases)==len(logs)==60
assert sorted(Counter(c['kind'] for c in cases).values())==[12]*5
out=io.StringIO()
writer=csv.writer(out,lineterminator='\n')
writer.writerow(['case','kind','events','app_errors','sheet_errors','capacity','first_reserved','initial_free','other_issued','reallocated_min','held_end','released_now','released_later','quantity_inputs','count_checks','changes'])
totals=Counter()
for c,p in zip(cases,logs):
    assert p['id']==c['id']
    expected=replay(c)
    assert p['transfer']==c['plan']+[c['request'],capacity(c['plan'])]
    def errors(arm):
        return sum(a!=b for a,b in zip(expected,p[arm],strict=True))
    other=1-c['events'][0][3]
    assert c['events'][0][2]==1 and expected[0]['status']=='ok'
    first_free=expected[0]['available']
    issued=expected[-1]['desks'][other][3]
    minimum=max(0,issued-first_free)
    held=sum(expected[-1]['held'])
    accepted=[e for e,v in zip(c['events'],expected) if v['status']=='ok']
    now=sum(e[5] for e in accepted if e[2]==8)
    later=sum(e[4] for e in accepted if e[2]==9)
    assert minimum<=now+later
    quantities=sum({1:1,2:2,3:0,4:2,8:2,9:1}[e[2]] for e in accepted)
    checks=sum(2 if e[2] in [2,4] else 1 if e[2] in [8,9] else 0 for e in accepted)
    totals.update(e['status'] for e in expected)
    totals.update(dict(app_errors=errors('app'),sheet_errors=errors('sheet'),reallocated=minimum,recoveries=int(minimum>0),
                 held=held,holding=int(held>0),release_now=now,release_later=later,qty=quantities,checks=checks,
                 inputs=6,events=len(expected)))
    writer.writerow([c['id'],c['kind'],len(expected),errors('app'),errors('sheet'),p['transfer'][-1],c['request'],first_free,issued,minimum,held,now,later,quantities,checks,len(accepted)])
print(totals)
if '--write' in sys.argv:(root/'results.csv').write_bytes(out.getvalue().encode())
else: assert out.getvalue().encode()==(root/'results.csv').read_bytes()
assert not totals['app_errors'] and not totals['sheet_errors']
