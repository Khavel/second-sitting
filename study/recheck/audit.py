"""Offline. No requests to AWS or model calls."""
import csv,json,sys,subprocess,io
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parents[1]/'scan'))
from handler import verify
rows=[]
for line in subprocess.check_output(['node',str(here/'replay.mjs')]).splitlines():
    d=json.loads(line)
    x,y=d['before'],d['after']
    start=verify(x)
    proposed=verify(y)
    keep=verify(y[:6]+[x[6]])
    assert start[0]==start[1] and proposed[0]==proposed[1]==keep[1]
    assert start[2]==keep[2]==proposed[2]==5040
    vals=[start[0],keep[0],proposed[0]]
    assert [None if v<0 else v for v in vals]==[d['delta'][k] for k in ('before','same','after')]
    assert (d['events']>0)==(proposed[0]>0)
    seq=lambda z:'-'.join(str(i+1) for i in z[6])
    rows.append([d['register'],d['crate'],d['additional'],*vals,seq(x),seq(y),d['events']])
assert len(rows)==len(set(tuple(r[:3]) for r in rows))==210
out=io.StringIO()
writer=csv.writer(out,lineterminator='\n')
writer.writerow('register crate additional first kept revised old_order new_order checked_events'.split())
writer.writerows(rows)
file=here/'results.csv'
if '--write' in sys.argv:file.write_bytes(out.getvalue().encode())
assert file.read_text()==out.getvalue()
print('Register, scenarios, first unsafe on old order, improved, booking rescued, net sets (feasible both), positive slips')
for i in [*sorted(set(r[0] for r in rows)),0]:
    s=[r for r in rows if not i or r[0]==i]
    print(i or 'All',len(s),sum(r[3]>r[4] for r in s),sum(r[5]>r[4] for r in s),sum(r[4]<0<=r[5] for r in s),sum(r[5]-r[4] for r in s if r[4]>=0),sum(r[8]>0 for r in s))
print('Gross loss, full restorations, partial restorations, registers with gains',
      sum(r[3]-r[4] for r in rows),sum(r[3]==r[5]>r[4] for r in rows),
      sum(r[4]<r[5]<r[3] for r in rows),len({r[0] for r in rows if r[5]>r[4]}))
print('Negative or zero cases',sum(r[4]<0 for r in rows),sum(r[5]<=0 for r in rows),'events',sum(r[8] for r in rows))
