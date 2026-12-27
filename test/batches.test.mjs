import test from 'node:test'
import assert from 'node:assert/strict'
import {expandBatches,batchSummary} from '../src/batches.mjs'
import {tenMinutes,encode,decode,validatePlan} from '../src/model.mjs'
import {displayPlan,lookup,callText,delayTrial,atReturnLimit} from '../src/view.mjs'
import {pieceMargin} from '../src/margin.mjs'
import {unpackDesk,countDesk} from '../src/handoff.mjs'
import {quickView,readQuick} from '../src/forms.mjs'
import {board} from '../src/paint.mjs'
import {inspect} from '../src/solver.mjs'

const plates={type:'a',at:840,count:4,qty:60,mins:20}
const tumblers={type:'b',at:890,count:3,qty:60,mins:20}
const rows=[plates,tumblers]
const render=p=>displayPlan(p,lookup(p),'best')

test('two deliveries reproduce the seven-crate decision, pause, uncertainty and one-piece allowance',()=>{
  const p={...tenMinutes(),jobs:expandBatches(rows,840)}
  const v=render(validatePlan(p)),original=render(tenMinutes())
  assert.equal(v.qty,60)
  assert.equal(v.limit.time,890)
  assert.equal(callText(v).key,'Forecast · No time to spare')
  assert.match(board(v),/Allow 5 min/)
  assert.equal(pieceMargin(p,v.plan.ids).protectedQty,59)
  assert.equal(delayTrial(v,5).robust.max,0)
  assert.equal(delayTrial(v,1).robust.earliest,931)
  // Compare through the last promised pickup. The two inputs list the
  // post-pickup crates in different orders, which breaks ties differently.
  const work=x=>x.plan.steps.filter(c=>c.time<=930).map(c=>[c.start,c.time,c.a,c.b])
  assert.deepEqual(work(v),work(original))
  assert.deepEqual(decode(encode(p)),p)
  const m=unpackDesk(v.token)
  assert.equal(m.events.length,10)
  assert.equal(m.waits[0].from,880)
  assert.equal(m.waits[0].until,890)
  assert.deepEqual(countDesk(m,7),{a:0,b:0,next:m.events[7]})
})

test('each counted crate can move, lose a piece or be held independently',()=>{
  const p={...tenMinutes(),jobs:expandBatches(rows,840)}
  const planned=render(p).plan.ids
  p.jobs[0].held=1
  assert.ok(p.jobs.slice(1).every(j=>j.held===0))
  assert.equal(inspect(p,planned).max,59)
  assert.equal(render(p).qty,60)
  assert.deepEqual(render(p).plan.ids.slice(0,2),[1,2])
  assert.equal(plates.qty,60)
  assert.equal(batchSummary('sets',rows,840),'7 crates · 240 plates + 180 tumblers · 140 min of work, plus any waits.')
  assert.match(batchSummary('cups',[{...plates,count:1,qty:1}],840),/^1 crate · 1 small cup · 20 min/)
})

test('shelf-only, one to eight, overflow and out-of-day deliveries have explicit bounds',()=>{
  assert.deepEqual(expandBatches([],840),[])
  assert.match(batchSummary('sets',[],840),/Only ready stock/)
  assert.equal(expandBatches([{...plates,count:8}],840).length,8)
  for(const entry of [null,{},'a',[{...plates,type:'z'}],[{...plates,count:3.1}],[{...plates,count:0}],
    [{...plates,count:9}],[plates,plates,tumblers],[{...plates,qty:0}],[{...plates,qty:10000}],
    [{...plates,mins:0}],[{...plates,mins:91}],[{...plates,at:839}],[{...plates,at:1440}]]){
    assert.throws(()=>expandBatches(entry,840))
  }
})

test('a later arrival tolerance removes the zero-margin warning on a custom plan',()=>{
  const p={...tenMinutes(),jobs:expandBatches([plates,{...tumblers,at:889}],840)}
  assert.equal(atReturnLimit(render(p)),false)
  assert.equal(callText(render(p)).key,'Forecast · All pickups fit')
  assert.equal(atReturnLimit(render({...p,a:310,b:310,jobs:[]})),false)
})

test('new plans preserve entry order and accept non-consecutive delivery and booking fields',()=>{
  const values={now:'14:00',a:120,b:120,qty:60,need:'pair',time0:'15:30',a0:90,b0:90,
    time7:'15:30',a7:90,b7:90,eta1:'14:00',count1:4,size1:60,work1:20,
    eta9:'14:50',count9:3,size9:60,work9:20}
  const fields={dataset:{kind:'sets'},elements:{namedItem:key=>{
    const value=values[key]
    return {value,valueAsNumber:value,type:typeof value==='number'?'number':'time',focus(){}}
  }},querySelectorAll:s=>(s==='[data-pack]'?[{pack:'1',item:'a'},{pack:'9',item:'b'}]:[{reserve:'0'},{reserve:'7'}]).map(dataset=>({dataset}))}
  const p=readQuick(fields)
  assert.deepEqual(p.orders,[{time:930,a:90,b:90},{time:930,a:90,b:90}])
  assert.deepEqual(p.jobs,expandBatches(rows,840))
  assert.equal(render(p).qty,60)
  values.count9=5
  assert.throws(()=>readQuick(fields),/eight/)
  values.count9=3
  values.time7='13:59'
  assert.throws(()=>readQuick(fields),/Pickup 2/)
  assert.match(quickView('cups'),/Either cup size/)
  assert.match(quickView('sets'),/Tumbler crates/)
})
