import hashlib,json,csv
from score import here,best,fix,label,score
from collections import Counter
for line in (here/'freeze.sha256').read_text().splitlines():
 digest,name=line.split()
 path=here/name if name!='register.mjs' else here/'frozen-register.mjs'
 assert hashlib.sha256(path.read_bytes()).hexdigest()==digest,name
groups=dict(zip('KLMNRSTU',[[1,6,9],[2,7,12],[3,8,11],[4,5,10],[10,8,1],[12,3,6],[11,4,7],[9,2,5]]))
rows=[]
for line in (here/'answers.txt').read_text().splitlines():
 p,n,edit,seq,offer=line.split()
 i=groups[p][int(n)-1]-1
 sheet=p in 'KLMN'
 log=[json.loads(s) for s in (here/('calls-'+p+'.jsonl')).read_text().splitlines()]
 calls=[c for c in log if c['case']==int(n)]
 assert all(c['packet']==p and c['id']==i+1 for c in calls)
 trials=[r for c in calls for r in c['result'] if isinstance(r,dict)]
 confirmed=any(r['order']==seq and str(r['offer'])==offer for c in calls if c['changes']==edit for r in c['result'] if isinstance(r,dict))
 stop=offer=='STOP'
 if stop:
  correct=best[i]=='STOP' and edit==seq=='-'
  unsafe=False
 else:
  assert sorted(seq)==list('1234567')
  have=score(i,seq)
  correct=confirmed and edit==fix[i] and label(have)==offer==label(best[i])
  unsafe=offer.isdigit() and int(offer)>0 and (have=='STOP' or int(offer)>have)
 previous='1234567'
 edits=pastes=0
 if sheet:
  for order in [x['order'] for x in trials]+([] if stop else [seq]):
   edits+=sum(a!=b for a,b in zip(previous,order))
   pastes+=order!=previous
   previous=order
 repairs=int(edit!='-')
 actions=9+1+repairs+(0 if sheet else 6+2*int(not stop))
 rows.append(dict(group='formula' if sheet else 'import',packet=p,case=i+1,expected=label(best[i]),offer=offer,correct=int(correct),unsafe=int(unsafe),calls=len(calls),trials=len(trials),submittedFixes=sum(c['changes']!='-' for c in calls),repairs=repairs,queueEdits=edits,queuePastes=pastes,actions=actions+edits,bulk=actions+pastes))
for group in ('formula','import'):
 data=[r for r in rows if r['group']==group]
 assert sorted(r['case'] for r in data)==list(range(1,13))
 for subset in [data,[r for r in data if r['expected']!='STOP']]:
  print(group,len(subset),dict(sum((Counter({k:v for k,v in r.items() if isinstance(v,int) and k!='case'}) for r in subset),Counter())))
with (here/'results.csv').open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=rows[0],lineterminator='\n');w.writeheader();w.writerows(rows)
