"""Verify every response field against a separate replay, not just tool agreement."""
import csv, json, io, sys, hashlib
from pathlib import Path
from collections import Counter
from oracle import replay
folder=Path(__file__).parent
for line in (folder/'freeze.sha256').read_text().splitlines():
    digest,file=line.split()
    assert hashlib.sha256((folder/file).read_bytes()).hexdigest()==digest,file
cases=json.loads((folder/'cases.json').read_bytes())
logs=sum([json.loads((folder/f'block{i}.json').read_bytes()) for i in [1,2,3]],[])
assert len(cases)==len(logs)==60
assert sorted(Counter(c['kind'] for c in cases).values())==[10]*6
out=io.StringIO()
writer=csv.writer(out,lineterminator='\n')
writer.writerow(['case','kind','events','app_errors','sheet_errors','commits','stale','repeat','short','hold','invalid','issued_pairs'])
total=Counter()
for n,(c,pair) in enumerate(zip(cases,logs),1):
    assert c['id']==pair['id']==n and c['kind']==pair['kind']
    expected=replay(c)
    def errors(arm):
        assert len(pair[arm])==len(expected)
        return sum(a!=b for a,b in zip(expected,pair[arm]))
    counts=Counter(e['status'] for e in expected)
    qty=sum(ev[4] for ev,r in zip(c['events'],expected) if ev[2]==1 and r['status']=='ok')
    assert counts['short']==1 and counts['invalid']==1
    assert sum(ev[2]==3 and r['status']=='ok' for ev,r in zip(c['events'],expected))==sum(ev[2]==1 and r['status']=='ok' for ev,r in zip(c['events'],expected))
    writer.writerow([n,c['kind'],len(expected),errors('app'),errors('sheet'),*[counts[k] for k in ('ok','stale','repeat','short','hold','invalid')],qty])
    total.update(counts)
    total.update(dict(app_errors=errors('app'),sheet_errors=errors('sheet'),sets=qty))
print(total)
if '--write' in sys.argv:(folder/'results.csv').write_bytes(out.getvalue().encode())
else:assert (folder/'results.csv').read_bytes()==out.getvalue().encode()
assert not total['app_errors'] and not total['sheet_errors']
