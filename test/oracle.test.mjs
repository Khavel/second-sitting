import test from 'node:test';
import assert from 'node:assert/strict';
import { solve } from '../src/solver.mjs';

// For a fixed processing order, delaying any start can only delay supply.
// Trying every permutation includes waiting for a job that hasn't arrived yet.
function* schedules(p, pending = p.jobs, desk = p.now, events = []) {
  if (!pending.length) {
    yield events;
    return;
  }
  for (const [i, job] of pending.entries()) {
    const time = Math.max(desk, job.at) + job.mins;
    const release = { time, a: 0, b: 0, [job.type]: job.qty - job.held };
    yield* schedules(p, pending.filter((_, j) => i !== j), time, [...events, release]);
  }
}

function* allocations(need, n) {
  if (need === 'either') {
    for (let a = 0; a <= n; a++) yield [a, n - a];
  } else {
    yield [need === 'b' ? 0 : n, need === 'a' ? 0 : n];
  }
}

function oracle(p) {
  let max = -1;
  let earliest = null;
  for (const releases of schedules(p)) {
    // Replay the ledger minute by minute, including orders after the last job.
    const end = Math.max(releases.at(-1).time, ...p.orders.map(o => o.time));
    const ledger = [];
    let { a, b } = p;
    for (let t = p.now; t <= end; t++) {
      for (const r of releases) if (r.time === t) {
        a += r.a;
        b += r.b;
      }
      for (const o of p.orders) if (o.time === t) {
        a -= o.a;
        b -= o.b;
      }
      ledger.push([a, b]);
    }
    if (ledger.some(([x, y]) => x < 0 || y < 0)) continue;

    // Withdraw the same concrete mix permanently from the chosen minute.
    function feasible(n, from) {
      for (const [takeA, takeB] of allocations(p.need, n)) {
        if (ledger.every(([x, y], i) => i < from || (x >= takeA && y >= takeB))) return true;
      }
      return false;
    }
    for (let n = p.a + p.b; n > max; n--) {
      if (feasible(n, 0)) {
        max = n;
        break;
      }
    }
    for (let t = p.now; t <= end && (earliest === null || t < earliest); t++) {
      if (feasible(p.qty, t - p.now)) {
        earliest = t;
        break;
      }
    }
  }
  return { max, earliest };
}

function check(p) {
  const expected = oracle(p);
  const description = JSON.stringify(p);
  const { max, earliest } = solve(p);
  assert.deepEqual({ max, earliest }, expected, description);
}

test('a split now must protect both withdrawals at the completion minute', () => {
  check({
    v: 1, kind: 'cups', now: 600, a: 3, b: 3, qty: 4, need: 'either',
    orders: [{ time: 603, a: 3, b: 0 }, { time: 603, a: 0, b: 1 }],
    jobs: [{ type: 'a', qty: 3, held: 1, at: 600, mins: 3 }],
  });
});

test('waiting for the urgent job beats processing the available job first', () => {
  check({
    v: 1, kind: 'sets', now: 600, a: 1, b: 0, qty: 1, need: 'pair',
    orders: [{ time: 603, a: 2, b: 0 }],
    jobs: [
      { type: 'b', qty: 1, held: 0, at: 600, mins: 4 },
      { type: 'a', qty: 2, held: 0, at: 602, mins: 1 },
    ],
  });
});

test('seeded small instances match exhaustive schedules and allocations', () => {
  let seed = 0x5ec0ad;
  function draw(limit) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 2 ** 32) * limit);
  }
  for (let i = 0; i < 150; i++) {
    const now = 480 + draw(360);
    const kind = i % 2 ? 'cups' : 'sets';
    const need = ['pair', 'either', 'a', 'b', 'b', 'a'][i % 6];
    const orders = Array.from({ length: 1 + draw(3) }, () => {
      const a = draw(4);
      return { time: now + draw(15), a, b: a ? draw(4) : 1 + draw(3) };
    }).sort((x, y) => x.time - y.time);
    const jobs = Array.from({ length: 1 + i % 5 }, () => {
      const qty = 1 + draw(5);
      return {
        type: draw(2) ? 'a' : 'b', qty, held: draw(qty + 1),
        at: now + draw(7), mins: 1 + draw(4),
      };
    });
    check({ v: 1, kind, now, a: draw(8), b: draw(8), qty: 1 + draw(6), need, orders, jobs });
  }
});
