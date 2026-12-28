"""Paired deterministic workload. Does not read the answer key."""
import sys, subprocess, json, hashlib, csv
from pathlib import Path
from collections import Counter
import os
folder=Path(__file__).resolve().parent
sys.path.insert(0,str(folder.parent.parent/'team'))
from handler import initial, apply

def check_freeze():
    for line in (folder/'freeze.sha256').read_text().splitlines():
        h,f=line.split()
        assert hashlib.sha256((folder/f).read_bytes()).hexdigest()==h,f

def app(c):
    s=initial(c['plan'])
    trace=[]
    for event in c['events']:
        result=apply(s,event)
        trace.append({k:result[k] for k in ('status','rev','available')})
    return trace

def run(block):
    check_freeze()
    cases=json.loads((folder/'cases.json').read_bytes())[(block-1)*20:block*20]
    assert len(cases)==20
    def workbook():
        return json.loads(subprocess.check_output(['node',str(folder/'sheet.cjs')],input=json.dumps(cases).encode()))
    if block%2: book=workbook()
    results=[app(c) for c in cases]
    if not block%2: book=workbook()
    assert len(book)==len(results)
    return [dict(id=c['id'],kind=c['kind'],app=a,sheet=b) for c,a,b in zip(cases,results,book)]

if __name__=='__main__':
    block=int(sys.argv[1])
    assert 1<=block<=3
    pairs=run(block)
    data=json.dumps(pairs,separators=(',',':'))+'\n'
    if '--record' in sys.argv:
        with (folder/f'block{block}.json').open('xb') as f:f.write(data.encode())
    else:
        assert json.loads((folder/f'block{block}.json').read_bytes())==pairs
    print('Block',block,Counter(p['kind'] for p in pairs))
    for arm in ['app','sheet']:
        print(arm,Counter(e['status'] for p in pairs for e in p[arm]))
    print('Disagreements',[p['id'] for p in pairs if p['app']!=p['sheet']])
