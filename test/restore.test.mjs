import test from 'node:test'
import assert from 'node:assert/strict'
import {drillToken,carryShift,receiveShift,correctCheck} from '../src/checkpoint.mjs'
import {countDesk,unpackDesk} from '../src/handoff.mjs'
import {recover,revise,shiftNote} from '../src/recovery.mjs'
import {tenMinutes} from '../src/model.mjs'
import {marginView,insight} from '../src/paint.mjs'
import {lookup,displayPlan} from '../src/view.mjs'
import {pieceMargin} from '../src/margin.mjs'

const desk=()=>unpackDesk(drillToken())
test('a completed pickup cannot silently return to the shelf',()=>{
  const m=desk()
  assert.equal(correctCheck(m,1),0)
  assert.equal(correctCheck(m,2),null)
  assert.deepEqual([countDesk(m,2).a,countDesk(m,2).b],[60,60])
  assert.equal(correctCheck(m,2,false,true),1)
  assert.equal(correctCheck(m,3),2)
  const firm=m.events.findIndex(r=>r.why==='firm')
  assert.equal(correctCheck(m,firm+1),null)
  assert.equal(correctCheck(m,firm+1,false,true),firm)
  const n=receiveShift(carryShift(m,2))
  assert.throws(()=>correctCheck(n.manifest,2,false,true),/locked/)
  assert.throws(()=>correctCheck(m,4,true,true),/locked/)
})
test('unresolved holds round-trip even before the opening count',()=>{
  const m=desk()
  for(let i=0;i<m.events.length;i++){
    const d=receiveShift(carryShift(m,i,false,true))
    assert.ok(d.paused)
    assert.equal(d.preview,null)
    assert.equal(d.done,i)
    assert.equal(d.manifest.floor,i)
    assert.deepEqual(countDesk(m,i),countDesk(d.manifest,i))
  }
  assert.throws(()=>carryShift(m,m.events.length,false,true))
  assert.throws(()=>carryShift(m,0,false))
})
test('reloading a paused delay preserves the options, never invents agreement',()=>{
  const m=desk()
  const input={kind:'delay',at:895}
  const d=receiveShift(carryShift(m,4,true,input))
  assert.ok(d.paused&&d.practice)
  assert.equal(d.done,4)
  assert.equal(d.preview.tried,10)
  assert.equal(d.preview.pickups[0].time,930)
  assert.equal(d.preview.later.time,935)
  assert.deepEqual(d.preview.onTime.backup,{a:0,b:60})
  assert.equal(d.manifest.notes,undefined)
  const changed=revise(d.preview,'later')
  const e=receiveShift(carryShift(changed,5,true))
  assert.equal(e.paused,false)
  assert.equal(e.manifest.events.find(x=>x.why==='firm').time,935)
  assert.equal(countDesk(e.manifest,5).b,120)
})
test('a correction can be passed on while the next crate is unresolved',()=>{
  const m=desk()
  const n=revise(recover(m,4,{kind:'delay',at:895}),'later')
  const x={kind:'finish',at:916,qty:59}
  const saved=carryShift(n,n.floor,true,x)
  const d=receiveShift(saved)
  assert.equal(d.preview.from,916)
  assert.equal(d.preview.stock.b,119)
  assert.equal(d.preview.later.time,956)
  assert.match(shiftNote(d.manifest,d.done,d.preview),/ON HOLD/)
  assert.deepEqual(d.manifest.notes,n.notes)
  assert.equal(carryShift(d.manifest,d.done,true,d.preview.change),saved)
  assert.throws(()=>receiveShift(carryShift(m,4,true,{kind:'finish',at:905,qty:60})))
})
test('restoring an opening recount never confirms the original count',()=>{
  const d=receiveShift(carryShift(desk(),0,false,{kind:'opening',a:90,b:80}))
  assert.equal(d.done,0)
  assert.deepEqual(d.preview.stock,{a:90,b:80})
  assert.equal(d.preview.prefix.length,1)
  assert.equal(countDesk(d.manifest,d.done).a,0)
})
test('margin copy distinguishes late delivery from an on-time missing piece',()=>{
  const p=tenMinutes(),v=displayPlan(p,lookup(p),'best')
  const card=marginView(v)
  assert.match(insight(v),/Check the margin/)
  assert.match(card,/Make 59-set slip/)
  assert.match(card,/5 min late, full counts<\/b><strong>0/)
  assert.match(card,/P1, P2, T1, T2/)
  const alt=unpackDesk(pieceMargin(p,v.plan.ids).token)
  assert.equal(alt.events[1].a,-59)
  assert.equal(alt.events[1].b,-59)
  assert.deepEqual(alt.ids,v.plan.ids)
})
