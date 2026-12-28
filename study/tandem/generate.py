"""Freeze the synthetic paired workload with python -B generate.py.

Only cases.json goes to the runners. The outcome checks remain local.
"""
from collections import Counter
import json
from pathlib import Path
from random import Random

from oracle import replay, capacity

KINDS = ["conflict", "compatible", "shelf", "deadline", "retry", "reconnect"]


def limit(plan):
    opening, firm, due, arrival, duration = plan
    batches = min(3, (due - 840) // (2 * duration), max(0, (due - arrival) // duration))
    return max(0, min(opening, opening + 60 * batches - firm))


def draw(rng, kind, round_no):
    while True:
        plan = [rng.randint(60, 240), rng.randint(60, 360), rng.randint(880, 1020),
                rng.randint(840, 960), rng.randint(5, 30)]
        final = plan[:]
        if kind in ("shelf", "deadline"):
            if kind == "shelf":
                final[0] = rng.randint(60, 240)
            else:
                final[2] = rng.randint(880, 1020)
            change = limit(final) - limit(plan)
            if (change if round_no % 2 else -change) < 15:
                continue
        if limit(final) >= 36:
            assert capacity(plan) == limit(plan) and capacity(final) == limit(final)
            return plan, final


def make(index, kind, round_no):
    rng = Random(829301 + index)
    plan, final = draw(rng, kind, round_no)
    case = dict(id=index, kind=kind, plan=plan, events=[])
    events = case["events"]
    rev = 0
    left = limit(plan)
    expected_results = []
    first = (index - 1) % 2
    second = 1 - first

    def send(op, desk=0, a=0, b=0, *, status="ok", version=None, key=None):
        nonlocal rev, left
        event = [key if key is not None else len(events) + 1,
                 rev if version is None else version, op, desk, a, b]
        events.append(event)
        if status == "ok":
            rev += 1
            if op in (5, 6):
                left = limit(final)
            if op == 1:
                left -= a
        expected_results.append(dict(status=status, rev=-1 if op == 7 else rev,
                                     available=-1 if op == 7 else left))
        return event

    def duplicate(event):
        key, version, op, desk, a, b = event
        send(op, desk, a, b, status="repeat", version=version, key=key)

    if kind == "shelf":
        send(5, 0, final[0])
    elif kind == "deadline":
        send(6, 0, final[2])
    initial = rev
    # In conflicts both requests fit individually. Half leave no room.
    full = kind == "conflict" and round_no % 2 == 0
    n = left if full else rng.randint(10, left - 12)
    residual = left - n
    clash = kind == "conflict" or (kind != "compatible" and round_no % 3 == 1)
    m = rng.randint(max(6, residual + 1), left) if clash else rng.randint(6, residual)
    if kind == "reconnect":
        send(7, second, status="offline")
    original = send(1, first, n)
    if kind == "retry":
        duplicate(original)
    send(1, second, m, version=initial, status="stale")
    send(0, second, status="read")
    if clash:
        send(1, second, m, status="hold")
        m = residual
    if m:
        send(1, second, m)
    duplicate(original)
    send(1, first, n - 1, version=initial, key=original[0], status="id_conflict")

    missing = rng.randint(1, min(n - 1, 5))
    p, t = (n - missing, n) if round_no % 2 else (n, n - missing)
    partial = send(2, first, p, t)
    send(3, first, status="short")
    if m:
        send(2, second, m, m)
    if kind == "reconnect":
        send(7, first, status="offline")
        send(0, first, status="read")
    send(2, first, n, n)
    if kind == "retry":
        duplicate(partial)
    issued = send(3, first)
    if m:
        send(3, second)
    send(4, first, t, p)
    send(4, first, t - 1, p, status="invalid")
    if m:
        send(4, second, m, m)
    send(4, first, n, n)
    duplicate(issued)
    send(0, second, status="read")
    assert len(events) <= 24 and rev <= 20
    assert replay(case) == expected_results, (index, replay(case), expected_results)
    return case


def build():
    cases = [make(6 * r + j + 1, KINDS[(j + r) % 6], r)
             for r in range(10) for j in range(6)]
    assert len(set(tuple(c["plan"]) for c in cases)) == 60
    for start in range(0, 60, 20):
        counts = Counter(c["kind"] for c in cases[start:start+20])
        assert set(counts) == set(KINDS)
        print(counts)
    print(Counter(row["status"] for c in cases for row in replay(c)))
    print("Max events", max(len(c["events"]) for c in cases),
          "max revision", max(replay(c)[-1]["rev"] for c in cases))
    return cases


if __name__ == "__main__":
    payload = "[\n" + ",\n".join(json.dumps(c, separators=(",", ":")) for c in build()) + "\n]\n"
    Path(__file__).with_name("cases.json").write_bytes(payload.encode("ascii"))
