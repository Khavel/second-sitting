import test from 'node:test'
import assert from 'node:assert/strict'
import {gridPlan,gridValues} from '../src/grid.mjs'
import {cluster} from '../src/view.mjs'
import {combinedRisk,combinedView} from '../src/combined.mjs'
import {testLosses} from '../src/reserve.mjs'
import {unpackDesk} from '../src/handoff.mjs'
const shift=line=>gridPlan(gridValues(line))
const check=(line,d=5)=>{const p=shift(line);return combinedRisk(p,cluster(p),d)}
test('the fifth decision disappears only when the two independent risks meet',()=>{
  const r=check(5512)
  assert.deepEqual([r.missing,r.delay,r.both],[60,60,59])
  assert.match(combinedView(r,true),/179 tumblers/)
  const slip=unpackDesk(r.audit.token)
  assert.equal(slip.n,59)
  assert.equal(slip.events.find(e=>e.why==='extra').a,-59)
  assert.equal(r.at,890)
  assert.equal(r.p.jobs[r.group[0]].at,885)
  assert.ok(testLosses(r.audit.p,r.audit.best.ids,59).rows.every(x=>x.stays))
})
test('another shift still covers the full request, a third rules out lending',()=>{
  assert.equal(check(7536).both,30)
  const r=check(5485)
  assert.equal(r.both,0)
  assert.equal(r.atRisk,true)
  assert.equal(check(5512).atRisk,false)
  assert.doesNotMatch(combinedView(r,false),/reserveSlip/)
  assert.equal(check(5512,30).both,0)
})
test('test just the selected delivery and reject invalid time changes',()=>{
  const p=shift(5512),group=cluster(p),first=group[0]
  const r=combinedRisk(p,[first],1)
  assert.equal(r.audit.p.jobs[first].at,886)
  assert.equal(r.audit.p.jobs[group[1]].at,885)
  for(const d of [0,-1,1.5,600])assert.throws(()=>combinedRisk(p,group,d))
  assert.throws(()=>combinedRisk(p,[first,first],5))
})
