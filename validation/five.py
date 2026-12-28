"""Verify the shipped five-minute choice on both the original and new samples."""
import runpy, json, subprocess, csv
from pathlib import Path
from itertools import permutations
here=Path(__file__).resolve().parent
h=runpy.run_path(str(here/'holdout.py'))
trial=runpy.run_path(str(here.parent/'study/trial.py'))
rows=[]
for seed in [827144,827145]:
    h['sample'].__globals__['SEED']=seed
    sample=h['sample'](trial)
    observed=json.loads(subprocess.run(['node',str(here/'holdout.mjs'),str(here.parent)],input=json.dumps(sample),text=True,stdout=subprocess.PIPE,check=True).stdout)
    for i,(c,r) in enumerate(zip(sample,observed,strict=True),1):
        choices=[(m,h['swaps'](c,q)) for q in permutations(c['jobs']) if (m:=h['margin'](c,q))>=0]
        if not choices:
            assert r is None
            rows.append([seed,i,'hold','','','','',''])
            continue
        best=max(m for m,s in choices)
        expected=min((s,-m) for m,s in choices if m>=min(5,best))
        p=r['five']
        assert sorted(p['queue'])==sorted(c['jobs'])
        assert (p['swaps'],-p['margin'])==expected==(h['swaps'](c,p['queue']),-h['margin'](c,p['queue']))
        assert r['earliest']['margin']==best
        rows.append([seed,i,'keep',best,p['margin'],r['earliest']['swaps'],p['swaps'],' '.join(p['queue'])])
    group=[r for r in rows if r[0]==seed and r[2]=='keep']
    print(seed,len(group),'meet target',sum(r[4]>=5 for r in group),'swaps earliest vs buffer',sum(r[5] for r in group),sum(r[6] for r in group))
with (here/'five.csv').open('w',newline='') as f:
    w=csv.writer(f,lineterminator='\n')
    w.writerow(['seed','case','decision','bestMargin','targetMargin','earliestSwaps','targetSwaps','targetQueue'])
    w.writerows(rows)
