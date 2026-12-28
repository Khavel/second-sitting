"""Run python -B station.py. Local serialized storage test, no AWS calls or clients."""
import sys
from collections import Counter
from copy import deepcopy
from itertools import permutations, product
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "team"))
import handler

PLANS = ((120, 180, 60), (140, 210, 50), (166, 240, 46))


def oracle(plan, prefix, eta, due, locked):
    """Enumerate distinct remaining queues. Keep every tying on-time witness."""
    stock, firm, _ = plan
    best, first, witnesses = -1, None, []
    tails = set(permutations("P" * (4 - prefix) + "CCC"))
    for tail in tails:
        at = 840
        counts = dict(P=stock, C=stock)
        ready = stock
        steps = []
        for kind in ("P",) * prefix + tail:
            start = max(at, eta) if kind == "C" else at
            at = start + 20
            counts[kind] += 60
            pairs = min(counts.values())
            if pairs >= firm + locked and at <= 1020:
                first = min(first or at, at)
            if at <= due:
                ready = pairs
                steps.append([int(kind == "C"), start, at])
        if ready > best:
            best, witnesses = ready, []
        if ready == best:
            witnesses.append(steps)
    short = max(0, firm + locked - best)
    free = max(0, min(stock, best - firm) - locked)
    return short, first if short else None, free, witnesses


class Room:
    """Single DynamoDB row. Only the serialized item passes between requests."""
    def __init__(self, plan):
        self.key = handler.storage(self, "local", None, None, 100, plan)["room"]
        self.history = []
        self.uid = 0

    def put_item(self, *, Item, **kwargs):
        self.row = deepcopy(Item)

    def get_item(self, *, Key, ConsistentRead, **kwargs):
        assert ConsistentRead and Key["bucket"] == self.row["bucket"]
        return {"Item": deepcopy(self.row)}

    def send(self, op=0, a=0, b=0, expect="ok", rev=None, desk=0, replay=None):
        self.uid += 1
        event = replay or [self.uid, len(self.history) if rev is None else rev, op, desk, a, b]
        before = self.row
        view = handler.storage(self, "local", self.key, event, 101)
        assert view["status"] == expect, (event, expect, view)
        if expect == "ok":
            self.history.append(event)
        else:
            assert self.row == before, event
        assert view["rev"] == len(self.history) and view["events"] == self.history, view
        return view


def check(view, plan, prefix, eta, due=930, cancelled=False, issued=False):
    stock, firm, q = plan
    n = 0 if cancelled else q
    assert view["plan"] == [stock, firm, due, eta, 20], view
    assert view["desks"] == [[n, n, n, n if issued else 0, 0, 0], [0]*6], view
    assert view["held"] == [0, 0], view
    short, first, free, witnesses = oracle(plan, prefix, eta, due, n)
    assert (view["shortage"], view["remedy"], view["available"]) == (short, first, free), view
    assert view["order"] in witnesses, (view, witnesses)
    return short, first


def trial(plan, prefix, eta, stats):
    stock, firm, q = plan
    room = Room([stock, firm, 930, 890, 20])
    room.send(1, q)
    room.send(2, q, q)
    room.send(14, 930, 1, "invalid")
    for a, b in ((1, 1), (4, 1), (prefix, 0)):
        room.send(15, a, b, "invalid")
    late = deepcopy(room)
    late.send(12, eta)
    late.send(15, prefix, 1, "invalid")
    early = room.send(15, prefix, 1)
    short, _ = check(early, plan, prefix, 890)
    stats["short_before_notice"] += bool(short)
    room.send(expect="repeat", replay=room.history[-1])
    room.send(15, 5-prefix, 1, "invalid")
    room.send(12, eta)
    read = room.send(expect="read", rev=0, desk=1)
    short, first = check(read, plan, prefix, eta)
    assert short == 60
    if plan == PLANS[0] and eta == 891:
        assert first == {2: 931, 3: 940}[prefix]
        print(f"{prefix} opening plates, ETA 14:51 -> {first//60}:{first%60:02}")
    stats["handoffs"] += 1
    room.send(3, expect="risk")
    room.send(1, 1, expect="risk", desk=1)
    room.send(13, first, 1, "stale", rev=3)
    room.send(13, first-1, 1, "invalid")
    room.send(13, first+1, 1, "invalid")
    room.send(13, first, 0, "invalid")
    room.send(14, 930, 1, "stale", rev=3)
    room.send(14, 931, 1, "invalid")
    room.send(14, 930, 0, "invalid")

    yes = deepcopy(room)
    check(yes.send(13, first, 1), plan, prefix, eta, first)
    yes.send(3)
    check(yes.send(expect="read", desk=1), plan, prefix, eta, first, issued=True)
    stats["consented_issues"] += 1

    room.send(14, 930, 1)
    refusal = room.history[-1]
    room.send(expect="repeat", replay=refusal)
    room.send(14, 930, 1, "invalid")
    room.send(13, first, 1, "invalid")
    room.send(3, expect="risk")
    check(room.send(expect="read", desk=1), plan, prefix, eta)
    room.send(8, 0, q)
    final = room.send(expect="read", rev=0, desk=1)
    assert refusal in final["events"]
    left, next_time = check(final, plan, prefix, eta, cancelled=True)
    room.send(13, next_time or first, 1, "invalid")
    room.send(6, first, 0, "invalid")
    check(room.send(expect="read"), plan, prefix, eta, cancelled=True)
    stats["refused_then_cancelled"] += 1
    stats["still_short"] += bool(left)
    stats["missing_pairs"] += left


def boundaries():
    for plan in ([120,180,899,890,20], [120,180,930,889,20], [120,180,930,890,19]):
        Room(plan).send(15, 2, 1, "invalid")
    # A shift may also begin with an already committed station.
    for prefix in (2, 3):
        room = Room([120,180,930,890,20])
        room.send(15, prefix, 1)
        room.send(1, 60, expect="ok" if prefix == 2 else "hold")
    # Isolate the refusal guard from the separate opening-run guard.
    room = Room([120,180,930,890,20])
    room.send(1, 60)
    room.send(2, 60, 60)
    room.send(12, 891)
    room.send(14, 930, 1)
    room.send(8, 0, 60)
    room.send(6, 931, 0, "invalid")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Assertions must be enabled")
    boundaries()
    stats = Counter()
    for case in product(PLANS, (2, 3), range(891, 911)):
        try:
            trial(*case, stats)
        except Exception as error:
            raise AssertionError(case) from error
    assert stats == dict(handoffs=120, short_before_notice=60, consented_issues=120,
                         refused_then_cancelled=120, still_short=80, missing_pairs=960)
    print("PASS", dict(stats))
