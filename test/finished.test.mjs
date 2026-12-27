import test from 'node:test'
import assert from 'node:assert/strict'
import {packDesk,unpackDesk,countDesk} from '../src/handoff.mjs'
import {drillToken,carryShift,receiveShift} from '../src/checkpoint.mjs'
import {recover,revise,shiftNote} from '../src/recovery.mjs'

const desk=()=>unpackDesk(drillToken())
const finish=(at,qty=60)=>({kind:'finish',at,qty})

test('one minute of extra work on T1 moves T2 without restarting T1',()=>{
  const m=desk(),s=recover(m,4,finish(911))
  assert.equal(s.from,911)
  assert.deepEqual(s.onTime.backup,{a:0,b:60})
  assert.equal(s.later.time,931)
  const n=revise(s,'later'),r=n.events[4]
  assert.deepEqual(n.events.slice(0,4),m.events.slice(0,4))
  assert.deepEqual([r.start,r.time,r.was,r.b],[890,911,910,60])
  assert.equal(n.events[5].start,911)
  assert.equal(m.events[4].time,910)
  assert.match(shiftNote(n,5),/T1 cleared 60 of 60 at 15:11 instead of 15:10/)
})

test('a late crate with 59 tumblers counts once and survives both handover choices',()=>{
  const m=desk(),s=recover(m,4,finish(911,59))
  assert.deepEqual(s.stock,{a:180,b:119})
  assert.equal(s.prefix[4].leftB,119)
  assert.equal(s.onTime.backup.b,61)
  assert.equal(s.later.time,951)
  for(const choice of ['later','onTime']){
    const n=revise(s,choice)
    assert.deepEqual(n.journal[0][1],[3,911,59])
    const {manifest,done}=receiveShift(carryShift(n,n.floor,true))
    assert.deepEqual(manifest.events,n.events)
    assert.deepEqual(manifest.notes,n.notes)
    assert.equal(manifest.events.filter(r=>r.why==='release'&&r.id===m.events[4].id).length,1)
    assert.equal(countDesk(manifest,done).b,choice==='later'?119:180)
    assert.throws(()=>recover(manifest,4,finish(912)))
  }
})

test('an unchecked pickup in the finish minute is possible, a missed one needs consent',()=>{
  const m=desk()
  assert.deepEqual(recover(m,5,finish(930)).onTime.backup,{a:0,b:0})
  const s=recover(m,5,finish(931))
  assert.equal(s.onTime,null)
  assert.throws(()=>revise(s,'onTime'))
  assert.equal(s.later.time,931)
  const n=revise(s,'later')
  assert.deepEqual(n.events.slice(5,7).map(r=>[r.why,r.time]),[['release',931],['firm',931]])
  assert.equal(countDesk(n,7).b,0)
})

test('finish requires the next crate, whole minutes and an actual cleared count',()=>{
  const m=desk()
  for(const at of [909,910.5,1091,null,undefined])assert.throws(()=>recover(m,4,finish(at)))
  for(const qty of [-1,61,59.5,null])assert.throws(()=>recover(m,4,finish(911,qty)))
  assert.throws(()=>recover(m,1,finish(840)))
  assert.equal(recover(m,4,finish(1090,0)).stock.b,60)
  assert.deepEqual(recover(m,4,finish(910,59)).later,recover(m,4,{kind:'count',qty:59}).later)
})

test('reject a finish or downstream release after the second day',()=>{
  const jobs=Array.from({length:8},()=>({type:'a',at:1439,mins:90,qty:60,held:0}))
  const p={v:1,kind:'sets',now:1439,qty:1,need:'a',a:2,b:0,orders:[{time:1439,a:1,b:0}],jobs}
  let m=unpackDesk(packDesk(p,jobs.map((_,i)=>i),1439,1))
  for(let i=3;i<7;i++)m=revise(recover(m,i,finish(m.events[i].time+180)),'onTime')
  assert.equal(m.events.at(-1).time,2879)
  assert.throws(()=>recover(m,7,finish(m.events[7].time+1)),/past tomorrow/)
  assert.throws(()=>recover(m,10,finish(2880)))
  assert.equal(revise(recover(m,10,finish(2879,58)),'onTime').events.at(-1).a,58)
})
