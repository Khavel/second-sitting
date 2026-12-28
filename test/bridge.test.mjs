import test from 'node:test'
import assert from 'node:assert/strict'
import {tenMinutes,carterton} from '../src/model.mjs'
import {handoffPlan} from '../src/bridge.mjs'
import {displayPlan,lookup} from '../src/view.mjs'
function carry(p,mode='best'){return handoffPlan(displayPlan(p,lookup(p),mode))}
test('transfer only an eligible immediate loan',()=>{
  assert.deepEqual(carry(tenMinutes()),[120,180,930,890,20,60,60])
  assert.equal(carry(tenMinutes(),'list'),null)
  assert.equal(carry(carterton()),null)
  const p=tenMinutes()
  p.jobs[0].held=1
  assert.equal(carry(p),null)
})
test('show reordering explicitly when the lowest-edit plan covers less than maximum',()=>{
  const p=tenMinutes()
  p.a=p.b=210;p.qty=118;p.orders=[{a:128,b:128,time:959}]
  for(const j of p.jobs){j.mins=26;j.at=j.type==='a'?840:885}
  const v=displayPlan(p,lookup(p),'best')
  assert.equal(v.plan.max,142)
  assert.deepEqual(handoffPlan(v),[210,128,959,885,26,118,202])
})
test('later pickup and changes to individual crates do not transfer',()=>{
  const p=tenMinutes()
  p.jobs.filter(j=>j.type==='b').forEach(j=>j.at++)
  assert.equal(carry(p,'later'),null)
  p.jobs[0].mins=17
  assert.equal(carry(p),null)
})
