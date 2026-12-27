import test from 'node:test';
import assert from 'node:assert/strict';
import { arriving, bengaluru, carterton, decode, encode } from '../src/model.mjs';
import { solve } from '../src/solver.mjs';
import { countDesk, packDesk, unpackDesk } from '../src/handoff.mjs';
import { lookup, displayPlan } from '../src/view.mjs';

test('Bengaluru: one minute late changes the offer, not the booking', () => {
  const p = bengaluru();
  const { group, limit, r, listed } = lookup(p);
  assert.deepEqual(group, [4, 5, 6]);
  assert.deepEqual(limit, { status: 'limited', time: 885 });
  assert.equal(listed.max, 0);
  assert.equal(r.max, 60);
  assert.equal(r.earliest, p.now);
  const late = arriving(p, group, 886);
  const result = lookup(late);
  assert.equal(result.r.max, 0);
  assert.equal(result.r.earliest, 931);
  assert.equal(displayPlan(late, result, 'best').token, null);
  assert.equal(unpackDesk(displayPlan(late, result, 'later').token).time, 931);
});

test('Carterton: the listed queue and reordered queue issue different slips', () => {
  const p = carterton();
  const result = lookup(p);
  assert.deepEqual(result.limit, { status: 'limited', time: 738 });
  const listed = displayPlan(p, result, 'list');
  const best = displayPlan(p, result, 'best');
  assert.deepEqual(listed.gap, { a: 0, b: 20 });
  assert.deepEqual(unpackDesk(listed.token).draw, { a: 20, b: 0 });
  assert.deepEqual(unpackDesk(best.token).draw, { a: 20, b: 20 });
  assert.throws(() => unpackDesk(packDesk(p, listed.plan.ids, p.now, 40)));
  p.jobs[2].held = 1;
  const held = lookup(p);
  assert.equal(held.r.max, 39);
  assert.equal(held.r.earliest, 732);
  assert.equal(held.limit.status, 'impossible');
});

test('flexible quantities respect separate minima and tied releases precede both pickups', () => {
  const p = { ...carterton(), a: 5, b: 5, qty: 6,
    orders: [{ time: 721, a: 4, b: 0 }, { time: 722, a: 0, b: 4 }],
    jobs: [{ type: 'a', qty: 4, held: 0, at: 720, mins: 2 }] };
  const result = lookup(p);
  assert.equal(result.r.max, 2);
  assert.equal(result.r.earliest, 722);
  const desk = unpackDesk(displayPlan(p, result, 'later').token);
  assert.deepEqual(desk.draw, { a: 5, b: 1 });
  assert.deepEqual(desk.events.filter(e => e.time === 722).map(e => e.why),
    ['release', 'firm', 'extra']);
  assert.throws(() => unpackDesk(packDesk(p, [0], 720, 3)));
});

test('unfillable opening bookings never produce a slip', () => {
  const p = { ...carterton(), orders: [{ time: 720, a: 21, b: 0 }] };
  const result = lookup(p);
  assert.equal(result.r.max, -1);
  assert.equal(result.r.earliest, null);
  for (const mode of ['list', 'best', 'later']) {
    assert.equal(displayPlan(p, result, mode).token, null);
  }
});

test('plan links preserve held items and reject malformed or extended payloads', () => {
  const p = carterton();
  p.jobs[0].held = 4;
  const link = encode(p);
  assert.deepEqual(decode(link), p);
  assert.throws(() => decode(link + '!'));
  const data = JSON.parse(atob(link.replaceAll('-', '+').replaceAll('_', '/')));
  const linkFor = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  assert.throws(() => decode(linkFor([...data, 0])));
  data[8][0][2] = 21;
  assert.throws(() => decode(linkFor(data)));
});

// Reconcile physical counts from the original crates and bookings, not plan.balance.
function checkDesk(v) {
  const { p, qty, when, token, plan, full } = v;
  assert.equal(Boolean(token), qty > 0);
  assert.equal(Boolean(v.deficit), !full);
  if (!token) return;
  const desk = unpackDesk(token);
  assert.deepEqual(desk.p, p);
  assert.deepEqual(desk.ids, plan.ids);
  assert.equal(desk.time, when);
  assert.equal(desk.n, qty);
  if (full) assert.deepEqual(desk.events, v.rows);
  const { a, b } = desk.draw;
  if (p.need === 'either') assert.equal(a + b, qty);
  else assert.deepEqual([a, b], [p.need === 'b' ? 0 : qty, p.need === 'a' ? 0 : qty]);
  const expected = [{ time: p.now, why: 'opening', a: p.a, b: p.b }];
  let time = p.now;
  for (const id of desk.ids) {
    const j = p.jobs[id];
    time = Math.max(time, j.at) + j.mins;
    expected.push({ time, why: 'release', a: 0, b: 0, [j.type]: j.qty - j.held });
  }
  for (const o of p.orders) expected.push({ time: o.time, why: 'firm', a: -o.a, b: -o.b });
  expected.push({ time: when, why: 'extra', a: -a, b: -b });
  expected.sort((x, y) => x.time - y.time);
  assert.equal(desk.events.length, expected.length);
  let x = 0, y = 0;
  for (const [i, row] of expected.entries()) {
    const e = desk.events[i];
    assert.deepEqual({ time: e.time, why: e.why, a: e.a, b: e.b }, row);
    x += row.a;
    y += row.b;
    assert.ok(x >= 0 && y >= 0);
    assert.deepEqual([e.leftA, e.leftB], [x, y]);
    assert.deepEqual(countDesk(desk, i + 1), { a: x, b: y, next: desk.events[i + 1] ?? null });
  }
}

test('120 seeded decisions reconcile all desk modes and cutoff boundaries', () => {
  let seed = 894;
  const draw = n => Math.floor(((seed = Math.imul(seed, 48271) >>> 0) / 2 ** 32) * n);
  for (let i = 0; i < 120; i++) {
    const p = { ...(draw(2) ? carterton() : bengaluru()), now: 600,
      a: draw(10), b: draw(10), qty: 1 + draw(8),
      orders: Array.from({ length: 1 + draw(3) }, () =>
        ({ time: 600 + draw(21), a: draw(5), b: 1 + draw(4) })),
      jobs: Array.from({ length: i % 6 + 1 }, () => {
        const qty = 1 + draw(8);
        return { type: draw(2) ? 'a' : 'b', qty, held: draw(qty + 1),
          at: 600 + draw(10), mins: 1 + draw(6) };
      }) };
    p.need = [p.need, 'a', 'b'][draw(3)];
    try {
      const result = lookup(p);
      const { r, group, limit } = result;
      const fits = t => solve(arriving(p, group, t)).max >= p.qty;
      if (limit.status === 'limited') {
        assert.ok(fits(limit.time));
        assert.ok(!fits(limit.time + 1));
      } else if (limit.status === 'independent') assert.ok(fits(1439));
      else assert.ok(!fits(p.now));
      assert.equal(r.earliest === p.now, r.max >= p.qty);
      for (const mode of ['list', 'best', 'later']) {
        const v = displayPlan(p, result, mode);
        checkDesk(v);
        if (mode === 'later' && r.earliest !== null) {
          assert.equal(v.when, r.earliest);
          assert.equal(v.qty, p.qty);
          if (v.when > p.now) {
            // Before the claimed first release, even the previous release cannot serve all.
            const prev = v.plan.steps.filter(s => s.time < v.when).at(-1)?.time ?? p.now;
            assert.throws(() => unpackDesk(packDesk(p, v.plan.ids, prev, p.qty)));
          }
        }
      }
    } catch (error) {
      error.message += ' case ' + i + ': ' + JSON.stringify(p);
      throw error;
    }
  }
});
