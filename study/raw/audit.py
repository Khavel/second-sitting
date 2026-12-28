"""Independent arithmetic and count of workflow inputs. Python 3.10+."""
from pathlib import Path
from itertools import permutations
import csv,io,sys,json,hashlib
root=Path(__file__).resolve().parent
def read(n):return (root/n).read_text(encoding="utf-8").strip()
for f in ('freeze','transfer','repeat'):
 for line in read(f+'.sha256').splitlines():
  digest,name=line.split()
  assert hashlib.sha256((root/name).read_bytes().replace(b'\r\n',b'\n')).hexdigest()==digest,name
cases=json.loads(read('cases.json'))
passes=json.loads(read('handover.json'))
def answers(f):return {(r[0],int(r[1])):r[2:] for r in map(str.split,read(f+'.txt').splitlines())}
opening=answers('opening')
orders=[''.join(o) for o in permutations('1234567')]
def minute(s):return int(s[:2])*60+int(s[3:])
def diff(a,b):
 assert len(a)==len(b)
 return sum(x!=y for x,y in zip(a,b))
def trace(label,i,start,chosen,stage,prefix):
 events=[x for x in map(json.loads,read(prefix+'-'+label+'.jsonl').splitlines()) if x['id']==i]
 assert events
 past=None
 fields=edits=pastes=trials=manual=0
 seen=set()
 for e in events:
  values=e['input'].replace('/',',').split(',')
  assert len(values)==(42 if stage==0 else 3)
  fields+=len(values) if past is None else diff(values,past)
  past=values
  for r in e['result']:
   if 'order' not in r:continue
   order=r['order']
   seen.add(order)
   trials+=1
   if label in 'ABCJKL':
    manual+=int(bool(e['seq']))
    edits+=diff(start,order)
    pastes+=int(start!=order)
    start=order
 if chosen!='HOLD' and label in 'ABCJKL':
  edits+=diff(start,chosen)
  pastes+=int(start!=chosen)
 return events[-1]['input'],[fields,edits,pastes,len(events),trials,manual],chosen in seen or chosen=='HOLD'
out=[]
for run in ('first','repeat'):
 result=answers('received' if run=='first' else 'second')
 assert len(result)==20 and len(opening)==24
 for group in ('Sheet','Desk'):
  for case in cases:
   i=case['id']
   k=(i-1)//4+(3 if group=='Desk' else 0)
   op='ABCDEF'[k]
   rec='JKLMNO'[k]
   ans=opening[op,i]
   if case['truth'] is None:
    assert ans[0]=='HOLD' and str(i) not in passes[rec]
    out.append([run,group,i,'source stop','-',0,0,1,1,0,0,0,0,0,0,0,0,0,0])
    continue
   raw=case['truth']
   now,A,B,Q,due,P,T,*crates=raw.split(',')
   A,B,Q,P,T=map(int,[A,B,Q,P,T])
   jobs={str(n+1):(minute(t),int(m),int(q)-int(h),kind) for n,(t,kind,q,h,m) in enumerate(r.split('/') for r in crates)}
   def stock(order,when,a,b):
    assert sorted(order)==list('1234567')
    for key in order:
     t,m,q,kind=jobs[key]
     when=max(when,t)+m
     if when>minute(due):break
     if kind=='P':a+=q
     else:b+=q
    return a,b
   def spare(seq,when,a,b):
    p,t=stock(seq,when,a,b)
    return min(p-P,t-T)
   maximum=min(A,B,Q,max(spare(s,minute(now),A,B) for s in orders))
   issue=int(ans[0])
   first=ans[1]
   record,f,test1=trace(op,i,'1234567',first,0,'calls')
   unsafe=issue>min(A,B,Q,spare(first,minute(now),A,B))
   correct=(record==raw and issue==maximum and not unsafe)
   at,da,db=case['restart']
   left=[minute(at),A-issue-da,B-issue-db]
   packet=passes[rec][str(i)]
   assert packet['issued']==issue and packet['order']==first and packet['raw']==record and packet['recount']==[at,*left[1:]]
   n=sum(spare(o,*left)>=0 for o in orders)
   printed=spare(first,*left)>=0
   chosen,*balance=result[rec,i]
   values,g,test2=trace(rec,i,first,chosen,1,'calls' if run=='first' else 'repeat')
   assert values==','.join(map(str,packet['recount']))
   if chosen=='HOLD':good=n==0
   else:
    good=spare(chosen,*left)>=0 and list(stock(chosen,*left))==list(map(int,balance))
    unsafe|=spare(chosen,*left)<0
   exact=correct and good
   out.append([run,group,i,first,chosen,issue,n,int(exact),int(exact and test1 and test2),int(unsafe),int(chosen=='HOLD' and n>0),int(printed),*[x+y for x,y in zip(f,g)],int(chosen!='HOLD' and good)])
  sub=[r for r in out if r[:2]==[run,group]]
  print(run,group,{k:sum(r[j] for r in sub) for j,k in enumerate('issued feasible exact strict unsafe falseHold inheritedOK fields edits pastes calls orders manual served'.split(),5)})
  print('exceptions',[(r[2],r[7:11]) for r in sub if not r[8]])
buf=io.StringIO()
w=csv.writer(buf,lineterminator='\n')
w.writerow('run arm shift opening handover issued feasibleOrders exact strict unsafe falseHold inheritedOK fields edits pastes calls orders manual served'.split())
w.writerows(out)
if '--write' in sys.argv:(root/'results.csv').write_bytes(buf.getvalue().encode())
assert (root/'results.csv').read_text()==buf.getvalue()
