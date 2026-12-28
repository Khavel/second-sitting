"""Run one block. The independent answer key is used only by audit.py."""
import sys,json,hashlib,subprocess
from pathlib import Path
from collections import Counter
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent.parent/'team'))
from handler import initial,apply
def check():
    for line in (here/'freeze.sha256').read_text().splitlines():
        h,f=line.split()
        assert hashlib.sha256((here/f).read_bytes()).hexdigest()==h,f
def node(name,cases):
    return json.loads(subprocess.check_output(['node',str(here/name)],input=json.dumps(cases).encode()))
def run(k):
    check()
    cases=json.loads((here/'cases.json').read_bytes())[(k-1)*20:k*20]
    assert len(cases)==20
    if k%2: book=node('sheet.cjs',cases)
    plans=node('bridge.mjs',cases)
    logs=[]
    for c,p in zip(cases,plans,strict=True):
        assert p and p[:6]==c['plan']+[c['request']],c['id']
        state=initial(p[:5])
        result=[]
        for e in c['events']:
            v=apply(state,e)
            result.append({k:v.get(k) for k in ('status','rev','available','held','desks')})
        logs.append(dict(id=c['id'],transfer=p,app=result))
    if k%2==0: book=node('sheet.cjs',cases)
    for row,sheet in zip(logs,book,strict=True):row['sheet']=sheet
    return logs
if __name__=='__main__':
    k=int(sys.argv[1])
    assert k in (1,2,3)
    result=run(k)
    path=here/f'block{k}.json'
    if '--record' in sys.argv:
        with path.open('xb') as f:f.write((json.dumps(result,separators=(',',':'))+'\n').encode())
    else: assert json.loads(path.read_bytes())==result
    print(k,len(result),'pairs',sum(len(r['app']) for r in result),'events per arm')
    print('Differences',[r['id'] for r in result if r['app']!=r['sheet']])
    for arm in ['app','sheet']: print(arm,Counter(v['status'] for r in result for v in r[arm]))
