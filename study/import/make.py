import json, random
from pathlib import Path
out=Path(__file__).parent
rng=random.Random(508374)
def stamp(m):return f'{m//60:02}:{m%60:02}'
notes=[
 'Pickup1 has 157 tumblers. All other entries confirmed.',
 'C4 holds back 9 pieces. All other entries confirmed.',
 'The clerk cannot confirm the blank held count. No other changes.',
 'Ready has 106 tumblers. All other entries confirmed.',
 'Every row matches the original.',
 'C2 takes 14 minutes. All other entries confirmed.',
 'The new request is for 48 sets. All other entries confirmed.',
 'C5 has 6 held. All other entries confirmed.',
 'C6 arrival is unreadable. There is no confirmed substitute. Everything else matches.',
 'Every row matches the original.',
 'C1 arrives at 13:15. All other entries confirmed.',
 'Pickup1 has 183 plates. All other entries confirmed.']
cases=[]
for i in range(12):
 start=780
 rows=[['Row','Time','Plates','Tumblers','Sets','Held','Minutes'],['Ready','13:00',rng.randrange(87,122),rng.randrange(83,116),rng.randrange(40,66),'',''],['Pickup1',stamp(start+rng.randrange(68,89)),rng.randrange(145,188),rng.randrange(150,185),'','','']]
 types=list('PPPTTTT' if i%2 else 'TTTPPPP')
 rng.shuffle(types)
 for j,k in enumerate(types):
  n=rng.randrange(36,78)
  rows.append(['C'+str(j+1),stamp(start+rng.randrange(0,39)),n if k=='P' else 0,n if k=='T' else 0,'',rng.randrange(0,7),rng.randrange(11,21)])
 defect=[(2,3,''),(6,5,0),(4,5,''),(1,3,116),None,(4,6,140),(1,4,58),(7,5,95),(8,1,''),None,(3,1,'12:15'),(2,2,163)][i]
 if defect:
  r,c,x=defect
  rows[r][c]=x
 cases.append(dict(note=notes[i],csv='\n'.join(','.join(map(str,row)) for row in rows)))
(out/'cases.json').write_text(json.dumps(cases,indent=2)+'\n',encoding='utf8')
