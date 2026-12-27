"""Independent, deterministic worksheet and blinded scoring. Python 3, no dependencies."""
from itertools import permutations
from pathlib import Path
import json, random, sys, csv
base=Path(__file__).resolve().parents[1]/'evidence'
def run(c,seq,original=False):
    a,b=c['expected'] if original else c['count']
    t=c['start'] if original else c['restart']
    for tag in seq:
        qty,mins,ready=c['jobs'][tag]
        t=max(t,ready)+mins
        if t>c['due']: break
        if tag[0]=='P':a+=qty
        else:b+=qty
    return a,b
def fits(c,seq,original=False):return min(run(c,seq,original))>=c['need']
def group(c):
    if fits(c,c['jobs']):return 'match' if c['expected']==c['count'] else 'absorb'
    return 'swap' if any(fits(c,x) for x in permutations(c['jobs'])) else 'hold'
def generate():
    r=random.Random(24331227)
    buckets={k:[] for k in ['match','absorb','swap','hold']}
    for i in range(100000):
        if all(len(x)==6 for x in buckets.values()):break
        start=r.randrange(660,970,5)
        qty=r.randrange(20,66,5)
        shelf=[r.randrange(90,171,10),r.randrange(35,106,5)]
        count=shelf.copy()
        if r.random()>.25:count[r.randrange(2)]-=r.choice([1,2,3,4,5,7,9,10,12])
        jobs={x:[r.choice([30,40,45,50,60,65]),r.choice([9,10,12,15,18,20]),start+r.choice([0,0,0,5,10,15,20,25])] for x in r.sample(['T1','T2','T3','P2','P3','P4'],6)}
        c=dict(start=start,restart=start+r.choice([0,1,2,3,5]),issued=qty,expected=shelf,count=count,due=start+r.randrange(42,82),jobs=jobs)
        c['need']=min(run(c,jobs,True))-r.choice([0,0,0,1,2,5,10])
        if c['need']<=min(shelf) or count==shelf and not fits(c,jobs):continue
        g=group(c)
        if len(buckets[g])<6:buckets[g].append(c)
    assert all(len(x)==6 for x in buckets.values())
    cases=sum(buckets.values(),[])
    r.shuffle(cases)
    return cases
def mark(c,answer):
    # No condition, case ID or participant identity is passed to the grader.
    truth=group(c)
    try:
        decision,issued,a,b,queue=answer.strip().split()
        assert decision in ('KEEP','HOLD')
        ids=queue.split(',')
        assert sorted(ids)==sorted(c['jobs'])
        valid=fits(c,ids)
        optimal=truth!='hold'
        correct=(decision=='KEEP')==optimal
        stock=run(c,ids)==(int(a),int(b))
        locked=int(issued)==c['issued']
        unchanged=ids==list(c['jobs'])
        exact=correct and stock and locked and (valid if optimal else unchanged) and (truth=='swap' or unchanged)
        return [int(exact),int(decision=='KEEP' and not valid),int(decision=='HOLD' and optimal),int(not locked),int(not stock),0]
    except (ValueError,AssertionError,KeyError):
        return [0,0,0,0,0,1]
if __name__=='__main__':
    cases=generate()
    p=base/'takeover-cases.json'
    if '--freeze' in sys.argv:
        with p.open('x') as out:json.dump(cases,out,indent=2)
    assert cases==json.loads(p.read_text())
    if '--score' in sys.argv:
        rows=list(csv.DictReader((base/'takeover-answers.csv').open()))
        assert sorted((int(row['case']),row['aid']) for row in rows)==[(i,a) for i in range(1,25) for a in ('desk','sheet')]
        for aid in ['sheet','desk']:
            scored=[mark(cases[int(r['case'])-1],r['answer']) for r in rows if r['aid']==aid]
            print(aid,'exact, unsafe, unnecessary holds, changed issue, wrong stock, invalid',list(map(sum,zip(*scored))))
        for i,c in enumerate(cases,1):
            print(i,group(c),[(r['aid'],mark(c,r['answer'])[0]) for r in rows if int(r['case'])==i])
