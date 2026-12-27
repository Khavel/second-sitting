import test from 'node:test'
import assert from 'node:assert/strict'
import {tenMinutes,yelahanka,carterton,encode} from '../src/model.mjs'
import {callText,displayPlan,lookup} from '../src/view.mjs'
import {auditContent,board,insight} from '../src/paint.mjs'
import {unpackDesk,countDesk} from '../src/handoff.mjs'
import {recover,revise,shiftNote} from '../src/recovery.mjs'
import {drillToken,carryShift,receiveShift} from '../src/checkpoint.mjs'
import {csvFor,offerCsv} from '../src/share.mjs'
const view=p=>displayPlan(p,lookup(p),'best')
function copy(m,done,practice=false){
  const code=carryShift(m,done,practice)
  const read=receiveShift(code)
  assert.equal(read.practice,practice)
  assert.equal(read.done,done)
  assert.equal(read.manifest.floor,done)
  assert.equal(carryShift(read.manifest,done,practice),code)
  assert.deepEqual(read.manifest.events,m.events)
  assert.deepEqual(read.manifest.notes,m.notes)
  assert.deepEqual(countDesk(read.manifest,done),countDesk(m,done))
  assert.equal(shiftNote(read.manifest,done),shiftNote(m,done))
  return read
}
test('real loan sizes, hypothetical overlap. Keep 600 plates and 150 water tumblers back',()=>{
  const p=yelahanka(),v=view(p)
  assert.equal(p.jobs.length,0)
  assert.equal(v.qty,400)
  assert.equal(v.r.earliest,null)
  assert.equal(v.gap.a,50)
  assert.equal(v.gap.b,0)
  assert.match(callText(v).body,/50 plates short/)
  assert.match(insight(v),/assume/)
  assert.match(board(v),/Shelf check/)
  assert.match(csvFor(v),/Rejected scenario/)
  assert.match(offerCsv(v),/13:00,Booking 2,-600,0,0,1450/)
  const m=unpackDesk(v.token)
  for(let i=1;i<=m.events.length;i++)copy(m,i)
  for(const qty of [399,400,401,450])assert.equal(view({...p,qty}).full,qty<=400)
  assert.equal(view({...p,orders:[p.orders[0]]}).qty,450)
  assert.equal(view({...p,orders:[...p.orders].reverse()}).qty,400)
})
test('new tab reconstructs late driver, revised pickup, cleared pieces, and zero remaining stock',()=>{
  assert.equal(drillToken(),view(tenMinutes()).token)
  const m=unpackDesk(drillToken())
  const n=revise(recover(m,4,{kind:'delay',at:895}),'later')
  for(let i=n.floor;i<=n.events.length;i++)copy(n,i,true)
  const e=copy(n,7,true)
  assert.equal(countDesk(e.manifest,7).a+countDesk(e.manifest,7).b,0)
  assert.equal(e.manifest.events.find(r=>r.why==='firm').time,935)
  assert.throws(()=>recover(e.manifest,5,{kind:'count',qty:52}))
  assert.throws(()=>carryShift(e.manifest,6,true))
})
test('confirmed spares, changed opening count and two corrections survive a shift change',()=>{
  const initial=unpackDesk(drillToken())
  const rec=revise(recover(initial,0,{kind:'opening',a:121,b:120}),'onTime')
  copy(rec,1)
  const short=revise(recover(rec,4,{kind:'count',qty:59}),'onTime')
  const e=copy(short,short.floor)
  const more=revise(recover(e.manifest,e.done,{kind:'count',qty:57}),'onTime')
  assert.equal(more.notes.length,3)
  const after=copy(more,more.floor)
  assert.equal(countDesk(after.manifest,after.done).b,180)
  assert.equal(countDesk(after.manifest,after.done).a,181)
})
test('row 7536. A swap alone covers the missing tumbler without moving the collection',()=>{
  const m=unpackDesk(drillToken('swap'))
  assert.equal(m.n,30)
  assert.equal(m.events[4].time,885)
  const s=recover(m,4,{kind:'count',qty:59})
  assert.deepEqual(s.printed.backup,{a:0,b:1})
  assert.deepEqual(s.onTime.backup,{a:0,b:0})
  assert.equal(s.later,null)
  const next=revise(s,'onTime')
  assert.deepEqual(next.ids,[0,1,2,3,5,4,6])
  const after=next.events.find(r=>r.why==='firm')
  assert.deepEqual([after.time,after.leftA,after.leftB],[915,0,59])
  assert.deepEqual(countDesk(next,5).b,179)
  copy(next,next.floor,true)
})
test('a different plan, unconfirmed opening or out-of-range resume point cannot be used as a drill',()=>{
  const m=unpackDesk(drillToken())
  assert.throws(()=>carryShift(m,0))
  assert.throws(()=>carryShift(m,2,true))
  const cups=unpackDesk(view(carterton()).token)
  assert.throws(()=>receiveShift(carryShift(cups,4,true)))
  assert.throws(()=>receiveShift(encode(tenMinutes())))
  for(const bad of ['','not_a_shift','🚫','a'.repeat(4501),null,{},'--'])assert.throws(()=>receiveShift(bad))
  const c=carryShift(m,4,true),decoded=()=>JSON.parse(atob(c.replaceAll('-','+').replaceAll('_','/')))
  const put=x=>btoa(JSON.stringify(x)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/g,'')
  for(const mutate of [x=>x[5][1][4]++,x=>x[4]=100,x=>x[3].push([2,[1,850],1]),x=>x.push('unexpected'),x=>x[3]=Array(13).fill([4,[1,895],1])]){
    const x=decoded()
    mutate(x)
    assert.throws(()=>receiveShift(put(x)))
  }
})
test('every release in a transferable partial or flexible offer is replayed with exact original pieces',()=>{
  const p=carterton()
  for(const mode of ['list','best']){
    const v=displayPlan(p,lookup(p),mode),m=unpackDesk(v.token)
    for(let i=1;i<=m.events.length;i++)copy(m,i)
    assert.equal(m.n,mode==='list'?20:40)
    assert.match(auditContent(v),mode==='list'?/Rejected scenario/:/Forecast CSV/)
  }
})
