from pathlib import Path
import json,csv,hashlib,sys
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'release'))
from oracle import replay
for line in (here/'freeze.sha256').read_text().splitlines():
    digest,f=line.split()
    assert hashlib.sha256((here/f).read_bytes()).hexdigest()==digest,f
cases=json.loads((here/'cases.json').read_bytes())
order=json.loads((here/'order.json').read_bytes())
answers={}
for row in csv.reader((here/'answers.csv').read_text().splitlines()):
    if not row:continue
    code,decision,*nums=row
    assert code not in answers and code in order and decision in ('YES','NO','REFRESH') and len(nums)==6
    answers[code]=[decision,*map(int,nums)]
rows=[]
for code,(arm,pair) in order.items():
    c=cases[pair-1]
    s=replay(c)[-1]
    n,p,t,out,r,b=s['desks'][c['desk']]
    free=s['available']
    want='REFRESH' if c['kind']=='offline' else 'YES' if free>=c['want'] else 'NO'
    diff=[out-r,out-b] if out else [n-p,n-t]
    # Two hypothetical extra worksheet formulas, one for each piece.
    assert diff==[(out or n)-(ret if out else pack) for pack,ret in ((p,r),(t,b))]
    expected=[want,free,sum(s['held']),*diff]
    a=answers.get(code,['MISSING',-1,-1,-1,-1,0,0])
    rows.append(dict(id=code,arm=arm,pair=pair,kind=c['kind'],target=want,free=free,held=sum(s['held']),plates=diff[0],cups=diff[1],
      complete=int(expected==a[:5]),action_ok=int(a[0]==want),unsafe=int(a[0]=='YES' and want!='YES'),refused=int(a[0]=='NO' and want=='YES'),
      wrong_balance=int(a[1:5]!=expected[1:]),extra_refresh=int(a[0]=='REFRESH' and want!='REFRESH'),reported_subtractions=a[5],help=a[6],setup_values=6,prior_pack_or_return_checks=sum(e[2] in (2,4) for e in c['events']),missing=int(code not in answers)))
with (here/'results.csv').open('w',newline='') as f:
    w=csv.DictWriter(f,fieldnames=rows[0].keys(),lineterminator='\n')
    w.writeheader()
    w.writerows(rows)
for arm in ['desk','sheet']:
    print(arm,{k:sum(r[k] for r in rows if r['arm']==arm) for k in list(rows[0])[9:]})
for row in rows:
    if not row['complete']:print(row,answers.get(row['id']))
