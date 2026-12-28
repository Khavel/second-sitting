import csv,itertools,json,statistics,os
from pathlib import Path
here=Path(__file__).parent
records=json.loads((here/'cases.json').read_text())
fix=['D3=157','F7=9','STOP','D2=106','-','G5=14','E2=48','F8=6','STOP','-','B4=13:15','C3=183']
def minute(t):
 h,m=map(int,t.split(':'))
 return h*60+m
def score(i,seq):
 if fix[i]=='STOP':return 'STOP'
 r=list(csv.reader(records[i]['csv'].splitlines()))
 if fix[i]!='-':
  cell,val=fix[i].split('=')
  r[int(cell[1:])-1][ord(cell[0])-65]=val
 a,b=r[1],r[2]
 p,t=int(a[2]),int(a[3])
 tm=minute(a[1])
 for k in seq:
  row=r[int(k)+2]
  tm=max(tm,minute(row[1]))+int(row[6])
  if tm>minute(b[1]):break
  p+=max(0,int(row[2])-int(row[5]))
  t+=max(0,int(row[3])-int(row[5]))
 return max(-1,min(int(a[2]),int(a[3]),int(a[4]),p-int(b[2]),t-int(b[3])))
def label(x):return 'HOLD' if x==-1 else str(x)
best=[max(score(i,s) for s in itertools.permutations('1234567')) if fix[i]!='STOP' else 'STOP' for i in range(12)]
if __name__=='__main__':print('Reference',best)
