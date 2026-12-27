import test from 'node:test'
import assert from 'node:assert/strict'
import {trialShift,carryShift,receiveShift,correctCheck} from '../src/checkpoint.mjs'
import {countDesk} from '../src/handoff.mjs'
import {recover,revise,shelfBrief,shiftNote} from '../src/recovery.mjs'
import {readFile} from 'node:fs/promises'
import {slipFor} from '../scripts/takeover-aid.mjs'

const {manifest:m,done}=trialShift('trial.2433.short1')
const shelf=(b=59,at=855,a=120)=>({kind:'shelf',a,b,at})
const run=(...args)=>recover(m,done,shelf(...args))
test('Takeover preserves the issued sets and separates shelf loss from future releases',()=>{
  const before=structuredClone(m),s=run()
  assert.deepEqual(shelfBrief(s),['Change the order','Printed order at 15:15 · 240 plates + 179 tumblers','Revised order at 15:15 · 180 plates + 239 tumblers','From 14:15 · T1 → P2 → T2 → T3 → P3 → P4'])
  const r=revise(s,'onTime')
  assert.deepEqual(r.events.slice(0,done),before.events.slice(0,done))
  assert.equal(r.events[done].b,-1)
  assert.equal(r.events[done].why,'shelf')
  assert.equal(r.events.filter(e=>e.why==='extra').length,1)
  assert.match(shiftNote(r,r.floor),/Already out: New pickup 14:00/)
  assert.deepEqual(m,before)
})
test('One minute of recounting forces spares or explicit consent for 15:16',()=>{
  const s=run(59,856)
  assert.equal(shelfBrief(s)[0],'Hold the pickup')
  assert.deepEqual(s.options.map(o=>o.backup),[{a:0,b:1},{a:60,b:0}])
  assert.equal(s.later.time,916)
  assert.throws(()=>revise(s,'onTime',{a:0,b:0}))
  const changed=revise(s,'later')
  assert.equal(changed.events.find(e=>e.why==='firm').time,916)
  assert.equal(m.events.find(e=>e.why==='firm').time,915)
})
test('Matching shelf keeps the printed order and consumes no extra stock',()=>{
  const r=run(60)
  assert.equal(shelfBrief(r)[0],'Keep the order')
  assert.deepEqual(revise(r,'onTime').ids,m.ids)
})
test('Reject surplus, negative, fractional or missing counts and restart before a completed line',()=>{
  for(const args of [[61],[59,855,121],[-1],[58.2],[null],[59,854],[59,2880],[59,NaN]])assert.throws(()=>run(...args))
  assert.throws(()=>recover(m,0,shelf()))
  assert.throws(()=>recover(m,m.events.length,shelf()))
  const late=run(59,916)
  assert.equal(late.onTime,null)
  assert.throws(()=>revise(late,'onTime'))
})
test('Hold, accepted correction and repeated import replay the same stock exactly once',()=>{
  const hold=carryShift(m,done,'takeover',shelf())
  const a=receiveShift(hold)
  assert.ok(a.paused)
  assert.deepEqual(a.preview.stock,{a:120,b:59})
  const r=revise(a.preview,'onTime'),token=carryShift(r,r.floor,'takeover')
  for(let i=0;i<2;i++){
    const loaded=receiveShift(token)
    assert.equal(countDesk(loaded.manifest,loaded.done).b,59)
    assert.throws(()=>correctCheck(loaded.manifest,loaded.done,'takeover'))
    assert.equal(carryShift(loaded.manifest,loaded.done,'takeover'),token)
  }
  const again=revise(recover(r,r.floor,shelf(58)),'onTime')
  assert.equal(countDesk(again,again.floor).b,58)
  assert.equal(receiveShift(carryShift(again,again.floor,'takeover')).manifest.journal.length,2)
  assert.throws(()=>recover(again,done,shelf()))
})
test('All 24 experiment slips preserve the common prefix and produce valid desk proposals',async()=>{
  const cases=JSON.parse(await readFile(new URL('../evidence/takeover-cases.json',import.meta.url)))
  const counts={}
  for(const c of cases){
    const {manifest,done}=receiveShift(slipFor(c))
    const {a,b}=countDesk(manifest,done)
    assert.deepEqual([a,b],c.expected)
    const s=recover(manifest,done,shelf(c.count[1],c.restart,c.count[0]))
    const [label]=shelfBrief(s)
    counts[label]=(counts[label]||0)+1
    const proposed=revise(s,'onTime')
    assert.deepEqual(proposed.events.slice(0,done),manifest.events.slice(0,done))
    assert.ok(proposed.events.every(r=>r.leftA>=0&&r.leftB>=0))
    assert.deepEqual(receiveShift(carryShift(proposed,proposed.floor)).manifest.events,proposed.events)
  }
  assert.deepEqual(counts,{'Keep the order':12,'Change the order':6,'Hold the pickup':6})
})
