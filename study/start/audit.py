"""Check reported outcomes against the input registers and both timing implementations."""
import csv,sys
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path[:0]=[str(here.parent/'release'),str(here.parents[1]/'team')]
from oracle import replay
from handler import apply,initial
def minute(v):
    h,m=map(int,v.split(':'))
    return h*60+m
def load(file):
    with (here/file).open() as f:return list(csv.DictReader(f))
rows=load('results.csv')
assert sorted(x['trial'] for x in rows)==sorted(a+str(i) for a in 'AS' for i in range(1,4))
for row in rows:
    id=row.pop('trial')
    r={k:int(v) for k,v in row.items()}
    source=load(str(r['register'])+'.csv')
    ready,booking,*crates=source
    q=int(ready['Sets'])
    plan=[int(ready['Plates']),int(booking['Plates']),minute(booking['Time']),max(minute(c['Time']) for c in crates),int(crates[0]['Minutes'])]
    assert r['register']==int(id[1]) and plan[:2]==[r['opening'],r['promised']]
    seq=[[0,0,0,0,0,0],[1,0,1,0,q,0],[2,0,1,1,q,0],[3,1,2,0,q,q],[4,2,3,0,0,0]]
    ref=replay(dict(plan=plan,events=seq))
    s=initial(plan)
    for e,x in zip(seq,ref):
        out=apply(s,e)
        assert all(out[k]==v for k,v in x.items())
    assert ref[0]['available']==r['free_at_open'] and ref[2]['status']=='stale' and r['stale_rejected']
    assert out['desks'][0][3]==r['issued']==q and not any(out['desks'][1])
    assert out['rev']==r['revision']==3 and out['available']==r['final_free']==0
    assert r['complete'] and r['complete_without_retry']==int(not r['retry_inputs'])
    assert r['setup_inputs']+r['operating_inputs']+r['retry_inputs']==r['total_inputs']
    row.update(r,trial=id)
for a in 'AS':
    print(a,{k:sum(r[k] for r in rows if r['trial'][0]==a) for k in ('stale_rejected','complete_without_retry','complete','setup_inputs','operating_inputs','retry_inputs','total_inputs','manual_quantities','local_starts')})
