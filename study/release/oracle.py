"""Reference schedule and event ledger, independent of both subjects."""


def capacity(plan):
    opening, firm, due, arrival, duration = plan
    # Earliest reachable finish for each pair of crate counts. For a fixed
    # last crate the earliest predecessor dominates any later predecessor.
    finish = {(0, 0): 840}
    for p in range(5):
        for t in range(4):
            times = []
            if p:
                times.append(finish[p-1, t])
            if t:
                times.append(max(arrival, finish[p, t-1]))
            if times:
                finish[p, t] = min(times) + duration
    matched = max(min(p, t) for (p, t), end in finish.items() if end <= due)
    return max(0, opening - max(0, firm - matched * 60))


EMPTY = (0, 0, 0, 0, 0, 0)


def replay(c):
    total = capacity(c["plan"])
    desks = [EMPTY, EMPTY]
    held = [0, 0]
    accepted = {}
    results = []

    def free():
        return total - sum(d[0] for d in desks) - sum(held)

    def evaluate(event):
        key, seen, op, i, a, b = event
        if op == 0:
            return "read"
        if key in accepted:
            return "repeat" if accepted[key] == tuple(event) else "id_conflict"
        if seen != len(accepted):
            return "stale"
        if op == 1 and a > free():
            return "hold"
        if i not in (0, 1) or min(a, b) < 0:
            return "invalid"
        n, p, t, out, r, s = desks[i]
        if op == 1 and not n and a:
            desks[i] = (a, 0, 0, 0, 0, 0)
        elif op == 2 and n and not out and max(a, b) <= n:
            desks[i] = (n, a, b, 0, 0, 0)
        elif op == 3 and n and not out:
            if min(p, t) < n:
                return "short"
            desks[i] = (n, n, n, n, 0, 0)
        elif op == 4 and out and r <= a <= out and s <= b <= out:
            desks[i] = (n, p, t, out, a, b)
        elif op == 8 and not out and a < n and a <= min(p, t) and b <= n-a:
            held[i] += n - a - b
            desks[i] = (a, a, a, 0, 0, 0)
        elif op == 9 and not b and 1 <= a <= held[i]:
            held[i] -= a
        else:
            return "invalid"
        accepted[key] = tuple(event)
        return "ok"

    for event in c["events"]:
        if event[2] == 7:
            results.append(dict(status="offline", rev=-1, available=-1,
                                held=None, desks=None))
            continue
        status = evaluate(event)
        assert free() >= 0
        results.append(dict(status=status, rev=len(accepted), available=free(),
                            held=held[:], desks=[list(d) for d in desks]))
    return results
