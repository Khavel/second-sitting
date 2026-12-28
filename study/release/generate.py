"""Run python -B generate.py to reproduce the input file."""
from collections import Counter
import json
from pathlib import Path
from random import Random

from oracle import capacity, replay

KINDS = ["partial", "cancel", "recovery", "split", "unresolved"]


def draw(rng, target):
    while True:
        opening, firm = rng.randint(75, 240), rng.randint(60, 350)
        due, arrival, duration = rng.randint(880, 1020), rng.randint(840, 960), rng.randint(5, 30)
        batches = min(3, (due - 840) // (duration * 2), max(0, due - arrival) // duration)
        free = min(opening, opening + 60*batches - firm)
        if batches == target and free >= 36:
            plan = [opening, firm, due, arrival, duration]
            assert free == capacity(plan)
            return plan, free


def make(index, kind, variant, block):
    rng = Random(270743 + index)
    plan, free = draw(rng, (variant + block + KINDS.index(kind)) % 4)
    i = (variant + block + KINDS.index(kind)) % 2
    j = 1-i
    n = free if variant == 0 and kind != "split" else rng.randint(20, free-10)
    rest = free-n
    keep = rng.randint(5, n-9)
    cut = n-keep
    back = rng.randint(1, cut-4)
    locked = cut-back
    events, expected = [], []
    c = dict(id=index, kind=kind, plan=plan, request=n, events=events)
    rev = 0

    def send(op, desk, a=0, b=0, *, status="ok", delta=0, old=None, key=None):
        nonlocal rev, free
        row = [len(events)+1 if key is None else key, rev if old is None else old, op, desk, a, b]
        events.append(row)
        if status == "ok":
            rev += 1
            free += delta
        expected.append((status, rev, free) if op != 7 else ("offline", -1, -1))
        return row

    def retry(row):
        send(*row[2:], status="repeat", old=row[1], key=row[0])

    def issue(desk, qty):
        send(1, desk, qty, delta=-qty)
        send(2, desk, qty, qty)
        return send(3, desk)

    def revise(k, release):
        row = send(8, i, k, release, delta=release)
        retry(row)
        send(8, i, k, release+1, key=row[0], old=row[1], status="id_conflict")
        return row

    send(1, i, n, delta=-n)
    if kind == "split":
        send(1, j, rest, delta=-rest)
    if kind != "cancel" or variant % 2:
        packed = (keep, n) if (block+variant) % 2 else (n, keep)
        send(2, i, *packed)
        send(3, i, status="short")
        send(8, i, keep+1, 0, status="invalid")
    send(8, i, n, 0, status="invalid")
    send(8, i, keep, cut+1, status="invalid")
    before = rev

    if kind == "partial":
        released = cut if variant % 2 else back
        revise(keep, released)
        send(1, j, free, old=before, status="stale")
        send(1, i, free+1, status="hold")
        send(1, i, 1, status="invalid")
        send(3, i)
        send(8, i, 0, keep, status="invalid")
        amount = free
        receipt = issue(j, amount)
        send(4, j, amount, amount-1)
        send(4, j, amount-1, amount, status="invalid")
        send(4, j, amount, amount)
        retry(receipt)
    elif kind == "cancel":
        released = [0, back, n, n-1][variant]
        revise(0, released)
        send(3, i, status="invalid")
        send(8, i, 0, 0, status="invalid")
        send(1, j, free+1, status="hold")
        if released < n:
            send(9, i, n-released, delta=n-released)
        send(7, j, status="offline")
        send(0, j, status="read")
        issue(j, free-keep)
        issue(i, keep)
        send(8, i, 0, 0, status="invalid")
    elif kind == "recovery":
        revise(keep, back)
        send(9, i, 1, old=before, status="stale")
        send(9, i, locked+1, status="invalid")
        send(9, i, 0, status="invalid")
        send(9, i, 1, 1, status="invalid")
        send(1, j, free+locked, status="hold")
        first = send(9, i, 1, delta=1)
        send(3, i)
        retry(first)
        send(1, j, free+locked-1, status="hold")
        send(9, i, locked-1, delta=locked-1)
        issue(j, free)
        send(4, i, keep, keep)
    elif kind == "split":
        revise(keep, back)
        send(9, j, 1, status="invalid")
        send(2, j, rest, rest)
        send(8, j, rest-3, 1, delta=1)
        send(8, i, keep-2, 0)
        send(9, j, 3, status="invalid")
        send(9, i, locked+1, delta=locked+1)
        send(3, j)
        send(9, j, 2, delta=2)
        send(3, i)
        send(4, i, keep-2, keep-3)
    else:
        send(8, i, keep, 0, old=before-1, status="stale")
        revise(keep, 0)
        send(7, j, status="offline")
        send(0, j, status="read")
        send(1, j, rest+1, status="hold")
        send(3, i)
        send(4, i, keep, keep-1)
        send(8, i, 0, keep, status="invalid")
        send(9, j, 1, status="invalid")
        send(1, j, rest+1, status="hold")
        send(3, j, status="invalid")

    send(0, j, status="read")
    rows = replay(c)
    assert [(r["status"], r["rev"], r["available"]) for r in rows] == expected, index
    assert len(events) <= 24 and rev <= 20
    if kind == "unresolved":
        assert rows[-1]["held"][i] == cut and rows[-1]["desks"][j][3] == 0
    return c


def build():
    cases = []
    for block in range(3):
        slots = [(kind, variant) for variant in range(4) for kind in KINDS]
        Random(89033+block).shuffle(slots)
        for kind, variant in slots:
            cases.append(make(len(cases)+1, kind, variant, block))
        assert sum(c["events"][0][3] for c in cases[-20:]) == 10
    assert len({tuple(c["plan"]) for c in cases}) == 60
    return cases


if __name__ == "__main__":
    cases = build()
    rows = [r for c in cases for r in replay(c)]
    print(len(rows), Counter(r["status"] for r in rows))
    print(max(len(c["events"]) for c in cases), max(r["rev"] for r in rows))
    print(Counter(e[2] for c in cases for e in c["events"]))
    payload = "[\n" + ",\n".join(json.dumps(c, separators=(",", ":")) for c in cases) + "\n]\n"
    Path(__file__).with_name("cases.json").write_bytes(payload.encode("ascii"))

