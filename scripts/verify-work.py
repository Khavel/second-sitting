"""Independent check of queue feasibility, deadlines and cell-level accounting. Standard library only."""
import csv, json, statistics
from itertools import permutations
from pathlib import Path
p = Path(__file__).resolve().parents[1] / "evidence"
def read(name):
    with (p/name).open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))
cases=json.loads((p/"takeover-cases.json").read_text(encoding="utf-8"))
rows=read("work.csv")
audit=read("work-cells.csv")
assert len(rows)==len(cases)==24 and len(audit)==432
def run(c,seq,original=False,spare=0):
    t=c["start" if original else "restart"]
    stock=c["expected" if original else "count"].copy()
    stock[1]+=spare
    steps=[]
    ready=t if min(stock)>=c["need"] else None
    for name in seq:
        n,dt,eta=c["jobs"][name]
        t=max(t,eta)+dt
        j=int(name.startswith("T"))
        stock[j]+=n
        steps.append((name,t,j,stock[j]))
        if ready is None and min(stock)>=c["need"]:ready=t
    return ready,steps
def clock(t):return f"{t//60:02}:{t%60:02}"
def cells(c,seq,deadline,original=False,spare=0):
    ready,steps=run(c,seq,original,spare)
    assert ready is not None and ready<=deadline
    a,b=c["expected"]
    d={"P1_finish":clock(c["start"]),"P1_plates":a,"issue_plates":a-30,"issue_tumblers":b}
    at=c["expected" if original else "count"].copy()
    at[1]+=spare
    last=at.copy()
    for name,t,j,total in steps:
        d[name+"_finish"]=clock(t)
        d[name+("_tumblers" if j else "_plates")]=total-int(t>deadline)*c["need"]
        last[j]=total-c["need"]
        if t<=deadline:at[j]=total
    d.update(booking_plates=at[0]-c["need"],booking_tumblers=at[1]-c["need"])
    return {k:str(v) for k,v in d.items()},last

for i,(c,r) in enumerate(zip(cases,rows),1):
    assert i==int(r["case"])
    printed=list(c["jobs"])
    seq=r["accepted"].split()
    assert sorted(seq)==sorted(printed) and r["original"].split()==printed
    times=[run(c,q)[0] for q in permutations(printed)]
    earliest=min((t for t in times if t is not None),default=None)
    spare=int(r["spare"])
    assert (earliest is None)==bool(spare)
    if spare:
        assert not any(t is not None and t<=c["due"] for q in permutations(printed) for t,_ in [run(c,q,False,spare-1)])
    due=max(c["due"],earliest or 0)
    assert clock(due)==r["confirmedTime"]
    pre,_=cells(c,printed,c["due"],True)
    post,last=cells(c,seq,due,False,spare)
    assert last==[int(r["closingPlates"]),int(r["closingTumblers"])]
    log=[a for a in audit if int(a["case"])==i]
    assert len(log)==len(pre)==18
    assert {a["cell"]:a["planned"] for a in log}==pre
    assert {a["cell"]:a["accepted"] for a in log}==post
    assert all(int(a["rewrite"])==int(a["planned"]!=a["accepted"]) for a in log)
    re=sum(pre[k]!=post[k] for k in pre)
    common=35+10+1+2+int(c["start"]!=c["restart"])
    assert [int(r[k]) for k in ("paper","app","formula","net")]==[common+18+re,common+6,common,12+re]
    if spare:assert [int(r[k]) for k in ("holdPaper","holdApp")]==[common-7+18,common-7+6]
closed=[r for r in rows if r["spare"]=="0"]
assert len(closed)==20
assert statistics.median(int(r["net"]) for r in closed)==18
assert [sum(int(r[k]) for r in closed) for k in ("paper","app","formula","leanPaper")]==[1458,1096,976,1271]
print("PASS: 24 cases, 432 cells, 720 residual orders per case, 20 closed without spares, 4 holds.")
