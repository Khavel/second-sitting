"""Independent, exhaustive reference evaluator. No application imports."""
from itertools import combinations


def capacity(plan):
    opening, firm, due, arrival, duration = plan
    best = 0
    # Choose the three tumbler positions among seven, giving C(7,3)=35
    # different machine orders. Earliest-start scheduling dominates delaying
    # the same order, even when waiting for a delivery is necessary.
    for glasses in combinations(range(7), 3):
        clock, plates, tumblers = 840, 0, 0
        for position in range(7):
            glass = position in glasses
            if glass:
                clock = max(clock, arrival)
            clock += duration
            if clock > due:
                break
            if glass:
                tumblers += 60
            else:
                plates += 60
        best = max(best, min(plates, tumblers))
    return max(0, opening - max(0, firm - best))


def replay(case):
    plan = case["plan"][:]
    left = capacity(plan)
    rev = 0
    history, held, packed, returned = {}, {}, {}, {}
    results = []
    for event in case["events"]:
        key, expected, op, desk, a, b = event
        status = "invalid"
        if op == 7:
            results.append(dict(status="offline", rev=-1, available=-1))
            continue
        if op == 0:
            status = "read"
        elif key in history:
            status = "repeat" if history[key] == event else "id_conflict"
        elif expected != rev:
            status = "stale"
        elif op == 1 and a > left:
            status = "hold"
        elif op == 1 and desk not in held and a > 0:
            held[desk] = a
            left -= a
            status = "ok"
        elif op == 2 and desk in held and desk not in returned and max(a, b) <= held[desk]:
            packed[desk] = (a, b)
            status = "ok"
        elif op == 3 and desk in held and desk not in returned:
            if packed.get(desk) == (held[desk], held[desk]):
                returned[desk] = (0, 0)
                status = "ok"
            else:
                status = "short"
        elif op == 4 and desk in returned:
            p, t = returned[desk]
            if p <= a <= held[desk] and t <= b <= held[desk]:
                returned[desk] = (a, b)
                status = "ok"
        elif op in (5, 6) and not held:
            plan[0 if op == 5 else 2] = a
            left = capacity(plan)
            status = "ok"
        if status == "ok":
            rev += 1
            history[key] = event
        results.append(dict(status=status, rev=rev, available=left))
    return results
