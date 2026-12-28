"""Run python -B window.py to regenerate window.csv locally."""
import csv
import sys
from itertools import permutations
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "incident"))
from station import PLANS, Room, check

DUE, ETA = 930, 890


def enumerate_finishes(plan, prefix, arrival):
    """First sufficient pair count in every distinct queue consistent with the decision."""
    stock, firm, school = plan
    finishes = {}
    for tail in sorted(set(permutations("P" * (4 - prefix) + "CCC"))):
        if prefix == 2 and tail[0] != "C":
            continue  # Explicitly wait for cups, even if a third plate crate would tie.
        queue = "P" * prefix + "".join(tail)
        pieces = {"P": stock, "C": stock}
        at = 840
        for kind in queue:
            if kind == "C":
                at = max(at, arrival)
            at += 20
            pieces[kind] += 60
            if min(pieces.values()) >= firm + school:
                finishes.setdefault(at, []).append(queue)
                break
    earliest = min(finishes)
    return earliest, finishes[earliest]


def replay(plan, prefix, arrival):
    stock, firm, school = plan
    room = Room([stock, firm, DUE, ETA, 20])
    room.send(1, school)
    room.send(2, school, school)
    room.send(15, prefix, 1)
    if arrival != ETA:
        room.send(12, arrival)
    view = room.send(expect="read", desk=1)
    short, remedy = check(view, plan, prefix, arrival)
    if short:
        assert remedy > DUE
        room.send(13, remedy - 1, 1, expect="invalid")
        view = room.send(13, remedy, 1)
        check(view, plan, prefix, arrival, remedy)
    # First sufficient step in the Lambda witness, including an on-time case
    # where there is no remedy. Never substitute the requested deadline.
    counts = [stock, stock]
    for kind, _, finish in view["order"]:
        counts[kind] += 60
        if min(counts) >= firm + school:
            break
    else:
        raise AssertionError(view)
    earliest, ties = enumerate_finishes(plan, prefix, arrival)
    assert finish == earliest and remedy == (finish if finish > DUE else None)
    check(room.send(3), plan, prefix, arrival, remedy or DUE, issued=True)
    return finish, " ".join(ties)


def clock(at):
    return f"{at // 60:02}:{at % 60:02}"


def main():
    if not __debug__:
        raise RuntimeError("Enable assertions")
    rows = []
    for plan in PLANS:
        for arrival in range(ETA, 911):
            wait, wq = replay(plan, 2, arrival)
            third, tq = replay(plan, 3, arrival)
            rows.append(dict(stock=plan[0], firm=plan[1], school=plan[2],
                             arrival=clock(arrival), wait_finish=clock(wait),
                             third_finish=clock(third), wait_delay=max(0, wait-DUE),
                             third_delay=max(0, third-DUE), earlier_by=third-wait,
                             wait_queues=wq, third_queues=tq))
    assert len(rows) == 63
    assert sum(r["earlier_by"] > 0 for r in rows) == 30
    assert sum(r["earlier_by"] == 0 for r in rows) == 33
    print("Tolerance / wait / third / both / neither")
    for minutes in range(11):
        wait = sum(r["wait_delay"] <= minutes for r in rows)
        third = sum(r["third_delay"] <= minutes for r in rows)
        both = sum(max(r["wait_delay"], r["third_delay"]) <= minutes for r in rows)
        neither = len(rows) - wait - third + both
        assert wait == 3 * (minutes + 1)
        assert third == both == (0 if minutes < 10 else 33)
        print(minutes, wait, third, both, neither)
    with (HERE / "window.csv").open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=rows[0], lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    print("PASS: 63 paired cases, 126 policy replays")


if __name__ == "__main__":
    main()
