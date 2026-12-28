"""Run python holdout.py [path/to/second]. Python 3.10+ and Node 20+, no packages."""
import csv
from itertools import permutations
import json
from pathlib import Path
import random
import runpy
import subprocess
import sys

HERE = Path(__file__).resolve().parent
SEED = 827144
N = 240
POLICIES = ('fewest', 'default', 'earliest')
DELAYS = (0, 1, 5)


def sample(trial):
    # Keep trial.draw's stream through eligibility. No feasibility cap or quotas.
    old, _ = trial['draw']()
    assert len(old) == 24
    seen = {json.dumps(c, sort_keys=True) for c in old}
    cases = []
    r = random.Random(SEED)
    while len(cases) < N:
        start = r.randrange(660, 970, 5)
        ids = r.sample('P2 P3 P4 P5 T1 T2 T3'.split(), 7)
        jobs = {k: [r.randrange(25, 81, 5), r.randrange(8, 21), start+r.randrange(39)] for k in ids}
        stock = [r.randrange(50, 151, 5), r.randrange(40, 131, 5)]
        c = dict(start=start, restart=start+r.randrange(1, 10), issued=r.randrange(20, 66, 5),
                 expected=stock, jobs=jobs, due=start+r.randrange(50, 96))
        a, b = trial['run'](c, ids, True)
        need = c['need'] = min(a, b) - r.randrange(5)
        if need <= max(stock)+30:
            continue
        physical = c['count'] = stock.copy()
        physical[int(b <= a)] -= r.randrange(5, 26)
        if trial['fits'](c, ids):
            continue
        if any(physical[i]+sum(j[0] for k, j in jobs.items() if k[0] == t) < need
               for i, t in enumerate('PT')):
            continue
        key = json.dumps(c, sort_keys=True)
        if key not in seen:
            cases.append(c)
            seen.add(key)
    return cases


def margin(c, q):
    a, b = c['count']
    time = c['restart']
    for k in q:
        n, d, arrival = c['jobs'][k]
        time = max(time, arrival)+d
        if k.startswith('P'):
            a += n
        else:
            b += n
        if a >= c['need'] and b >= c['need']:
            return c['due']-time
    raise ValueError('Insufficient total stock')


def swaps(c, q):
    rank = {key: i for i, key in enumerate(c['jobs'])}
    return sum(rank[x] > rank[y] for i, x in enumerate(q) for y in q[i+1:])


def verify(i, c, result):
    feasible = [(swaps(c, q), m) for q in permutations(c['jobs']) if (m := margin(c, q)) >= 0]
    assert bool(feasible) == (result is not None), i
    row = dict(case=i, printed=' '.join(c['jobs']), feasible=len(feasible),
               decision='KEEP' if feasible else 'HOLD', offered=0)
    if not feasible:
        return row
    min_swaps = min(x for x, _ in feasible)
    max_margin, tie_swaps = min(((m, x) for x, m in feasible), key=lambda v: (-v[0], v[1]))
    fewest = result['fewest']
    assert fewest['swaps'] == min_swaps, i
    assert (result['earliest']['margin'], result['earliest']['swaps']) == (max_margin, tie_swaps), i
    assert result['offered'] == (max_margin > fewest['margin']), i
    row['offered'] = int(result['offered'])
    assert result['default'] == (result['earliest'] if fewest['margin'] == 0 else fewest), i
    for name in POLICIES:
        p = result[name]
        q = p['queue']
        assert sorted(q) == sorted(c['jobs']), i
        m = margin(c, q)
        assert m == p['margin'] >= 0 and swaps(c, q) == p['swaps'], i
        row[name+'_queue'] = ' '.join(q)
        row[name+'_margin'] = m
        row[name+'_swaps'] = p['swaps']
        row[name+'_extra'] = p['swaps']-min_swaps
        # The last necessary release is delayed in isolation. Same-minute releases count.
        for delay in DELAYS:
            row[name+'_kept_'+str(delay)] = int(m >= delay)
    return row


def main(root):
    if not __debug__:
        raise RuntimeError('Assertions must be enabled')
    cases = sample(runpy.run_path(str(root/'study/trial.py')))
    results = json.loads(subprocess.run(['node', str(HERE/'holdout.mjs'), str(root)],
                                        input=json.dumps(cases), text=True, stdout=subprocess.PIPE,
                                        check=True).stdout)
    rows = [verify(i, c, result) for i, (c, result) in enumerate(zip(cases, results, strict=True), 1)]
    keeps = [r for r in rows if r['feasible']]
    report = dict(seed=SEED, simulated=N, disjoint_from=24, permutations_per_case=5040,
                  holds=N-len(keeps), recoverable=len(keeps), choices=sum(r['offered'] for r in keeps),
                  feasible_above_252=sum(r['feasible'] > 252 for r in keeps),
                  scenario='Minutes overrun on last required release only, no replanning, ties meet deadline',
                  swaps='Adjacent swaps from printed queue, summed over recoverable cases',
                  default_rule='Use earliest if fewest has zero margin and an earlier option exists')
    for name in POLICIES:
        report[name] = dict(
            kept={str(d): sum(r[name+'_kept_'+str(d)] for r in keeps) for d in DELAYS},
            swaps=sum(r[name+'_swaps'] for r in keeps),
            extra_swaps=sum(r[name+'_extra'] for r in keeps),
            cases_with_extra_swaps=sum(r[name+'_extra'] > 0 for r in keeps),
            different_queue_from_fewest=sum(r[name+'_queue'] != r['fewest_queue'] for r in keeps))
    with (HERE/'holdout.csv').open('w', encoding='utf-8', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=list(keeps[0]), lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)
    summary = json.dumps(report, indent=2)
    (HERE/'holdout.json').write_text(summary+'\n', encoding='utf-8', newline='\n')
    print(summary)


if __name__ == '__main__':
    main(Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else HERE.parent)
