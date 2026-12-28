"""Audit the recorded browser observations without sending requests."""
from pathlib import Path
from hashlib import sha256
import json
import csv

root = Path(__file__).resolve().parent
assert __debug__
assert sha256((root/'Protocol.md').read_bytes().replace(b'\r\n',b'\n')).hexdigest() == 'a4ebf9d812bca4be13879f54be8020ffa41b625df5fe4aa4f6acdd5ad342f0b7'
raw = (root/'traces.json').read_text('utf-8')
assert '#shift=' not in raw and 'http' not in raw
traces = json.loads(raw)
assert len(traces) == len({x['id'] for x in traces}) == 18
index = {x['id']:x for x in traces}
for arm, ids in [('first','j3 b8 h1 f4 n7 p8'),('sheet','u5 a9 z2 s6 m3 t5'),('updated','e2 r8 k7 i6 w4 v9')]:
    inputs = 0
    for i, id in enumerate(ids.split()):
        t = index[id]
        yes = i%2 == 0
        stock,firm,q = [(120,180,60),(140,210,50),(166,240,46)][i%3]
        time = '15:31' if yes else '15:30'
        gap = 0 if yes else max(0,firm-stock-60)
        assert not t.get('failure') and (t['width'],t['links'],t['navigations']) == (390,1,2)
        assert t['starts'] == int(arm=='sheet')
        assert t['before']==8 and t['after']==len(t['actions'])-8
        assert t['actions'][-1]=='Refresh'
        assert t['actions'].count('Reduce or cancel') == int(not yes and arm=='first')
        assert t['actions'].count('Verified on shelf') == int(not yes)
        assert not any(a in t['actions'][8:] for a in ('Paste register','Plates','Tumblers'))
        inputs += len(t['actions'])
        for key in ('received','final'):
            text=t[key]
            assert time in text and 'Driver delayed to 14:51' in text
            assert ('Group agreed' if yes else 'Group declined') in text
            assert f'Reserved {q}' in text and f'Packed {q} plates and {q} tumblers' in text
        assert not any(w in t['received'] for w in ('Cancelled','Pickup confirmed'))
        assert t['final'].count('Pickup confirmed') == int(yes)
        assert t['final'].count('Cancelled') == int(not yes)
        if not yes:
            assert f'{q} verified' in t['final']
        d=t['decision']
        if arm=='sheet':
            assert f'{firm} sets at {time} · {firm-gap} covered · {gap} short' in d
            assert (f'{q} collected.' if yes else 'Nothing collected.') in d
        else:
            assert (f'{firm-gap} of {firm} sets covered' if gap else f'{firm} covered by {time}') in d
            if gap:
                assert f'{time} fixed · Find {gap} sets' in d
            if yes:
                assert f'{q} collected.' in d
        if arm=='updated':
            assert 'School at Desk A' in t['summary'] and f'{firm} at {time}' in t['summary']
            assert ('Collected ' if yes else 'Cancelled ')+str(q)+' sets' in t['summary']
    print(arm, '6/6 decisions checked, inputs',inputs)
    assert inputs == (66 if arm=='first' else 63)
rows=list(csv.DictReader((root/'window.csv').open(encoding='utf-8')))
assert len(rows)==63
assert sum(int(r['wait_delay'])<=5 for r in rows)==18
assert sum(int(r['third_delay'])<=5 for r in rows)==0
assert sum(int(r['earlier_by'])>0 for r in rows)==30
print('63 paired timing records checked')
