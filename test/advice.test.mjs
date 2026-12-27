import test from 'node:test'
import assert from 'node:assert/strict'
import {carterton,tenMinutes,arriving} from '../src/model.mjs'
import {lookup,displayPlan,callText,delayTrial} from '../src/view.mjs'
import {insight} from '../src/paint.mjs'
import {csvFor,offerCsv,shareView,saveView,readView} from '../src/share.mjs'

const view=(p,mode='best',group)=>displayPlan(p,lookup(p,group),mode)
const job=(type,qty=1,mins=10)=>({type,qty,mins,at:720,held:0})
const base={...carterton(),qty:1,a:1,b:1,orders:[{time:730,a:1,b:1}]}

test('a flexible return can wait only after changing the displayed mix',()=>{
  const v=view({...base,jobs:[job('b'),job('a')]})
  assert.equal(v.limit.status,'independent')
  assert.deepEqual(v.draw,{a:0,b:1})
  assert.equal(v.mixDeadline,720)
  assert.deepEqual(delayTrial(v,1).missing,{a:0,b:1})
  assert.match(callText(v).body,/L1 must arrive by 12:00/)
  assert.match(insight(v),/change the cup mix before lending/)
  assert.doesNotMatch(insight(v),/This return can wait/)
})

test('the earliest full collection requires a different queue and no partial loan',()=>{
  const p={...base,qty:2,need:'a',jobs:[job('a'),job('a',2,11)]}
  for(const mode of ['list','best']){
    const v=view(p,mode)
    assert.equal(v.plan.earliest,741)
    assert.match(callText(v).body,/12:11.*lend none now.*S2 → S1/)
  }
})

test('the rejected scenario and the safe desk offer have separate exports',()=>{
  const v=view(carterton(),'list')
  assert.match(csvFor(v),/Rejected scenario.*\r\n/)
  assert.match(csvFor(v),/12:00,New pickup,-20,-20,0,10/)
  assert.match(offerCsv(v),/Feasible partial offer/)
  assert.match(offerCsv(v),/12:00,New pickup,-20,0,0,30/)
  assert.match(shareView(v),/data-do="offerCsv"/)
  assert.throws(()=>offerCsv(view(tenMinutes(),'list')))
})

test('saved JSON restores the offer and selected delivery, including a subset of a group',()=>{
  const p=tenMinutes()
  for(const v of [view(p),view(p,'best',[3]),view(arriving(p,[3,4,5],891),'later')]){
    const saved=readView(JSON.parse(JSON.stringify(saveView(v))))
    assert.deepEqual(saved,{p:v.p,mode:v.mode,group:v.group})
    assert.equal(view(saved.p,saved.mode,saved.group).token,v.token)
  }
  assert.deepEqual(readView(p),{p,mode:'list',group:[3,4,5]})
  for(const bad of [{mode:'bad'},{group:[0,3]},{group:[3,3]},{group:[]},{group:[9]},{viewVersion:2}]){
    assert.throws(()=>readView({...saveView(view(p)),...bad}))
  }
})
