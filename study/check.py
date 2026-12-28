"""Audit published packet provenance, matched outcomes and all recorded confirmation trials."""
import json, csv, statistics, hashlib, sys, zipfile, xml.etree.ElementTree as ET
from pathlib import Path
w=Path(__file__).resolve().parent
def read(n):return json.loads((w/n).read_text('utf-8'))
def csvdata(n):
    with (w/n).open(encoding='utf-8',newline='') as f:return list(csv.DictReader(f))
rows=csvdata('scores.csv')
calls=csvdata('calls.csv')
assert len(rows)==48
assert len(set((x['case'],x['aid']) for x in rows))==48
packets=read('packets.json')
for i,r in enumerate(read('shifts.json')):
    pair=sorted([x for x in rows if int(x['case'])==i+1],key=lambda x:x['aid'])
    assert [x['aid'] for x in pair]==['0','1']
    assert pair[0]['feasible']==pair[1]['feasible']
    for x in pair:
        decision,sequence,a,b=x['answer'].split()
        if decision=='KEEP':
            assert any(q['packet']==x['packet'] and int(q['task'])==1+i%3 and q['order']==sequence and (a,b)==(q['plates'],q['tumblers']) for q in calls)
    control,assisted=[packets[x['packet']].split('One station. Ready and finish')[1] for x in pair]
    assert 'Decision support:' not in control and assisted.count('Decision support:')==3
    for j in (1,2,3):
        get=lambda t:t.split(str(j)+'. Restart ')[1].split('Decision support:')[0].split('\n\n')[0].strip()
        assert get(control)==get(assisted)
for label in ['0','1']:
    group=[x for x in rows if x['aid']==label]
    print('Aid',label,'median recalculations',statistics.median(int(x['calls']) for x in group))
    for action in ['KEEP','HOLD']:
        sub=[x for x in group if x['answer'].startswith(action)]
        print(action,len(sub),'orders',sum(int(x['calls']) for x in sub),'failed',sum(int(x['failedTrials']) for x in sub))
with zipfile.ZipFile(w/'Orders.xlsx') as z:
    for i in range(1,25):
        sheet=ET.fromstring(z.read('xl/worksheets/sheet%d.xml'%i))
        assert len(sheet.findall('.//{*}f'))==45
        assert int(sheet.find(".//{*}c[@r='G3']/{*}v").text)<0
for row in (w/'freeze.sha256').read_text().splitlines():
    h,n=row.split()
    data=packets[n[:3]].replace('\n','\r\n').encode() if n.startswith('Q') else (w/n).read_bytes()
    variants=[data] if n.endswith('xlsx') else [data,data.replace(b'\r\n',b'\n')]
    assert any(hashlib.sha256(v).hexdigest()==h.lower() for v in variants),n
print('All 24 pairs matched, KEEP orders verified, sheet formulas present and frozen inputs matched.')
