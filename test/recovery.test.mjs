import test from 'node:test'
import assert from 'node:assert/strict'
import {tenMinutes,carterton} from '../src/model.mjs'
import {lookup,displayPlan} from '../src/view.mjs'
import {unpackDesk,countDesk,paperText} from '../src/handoff.mjs'
import {recover,revise,shiftNote} from '../src/recovery.mjs'

const slip=p=>unpackDesk(displayPlan(p,lookup(p),'best').token)
const sent=m=>m.events.filter(r=>r.why==='extra'||r.why==='firm').map(r=>[r.why,r.id,r.a,r.b]).sort()
function audit(a,b){
  assert.deepEqual(sent(b),sent(a))
  assert.equal(b.events.filter(r=>r.why==='extra').length,1)
  let t=b.p.now
  for(const [i,r] of b.events.entries()){
    if(r.why==='release'){
      assert.ok(r.start>=t&&r.start>=a.p.jobs[r.id].at)
      assert.equal(r.time-r.start,a.p.jobs[r.id].mins)
      t=r.time
    }
    const balance=countDesk(b,i+1)
    assert.equal(r.leftA,balance.a)
    assert.equal(r.leftB,balance.b)
  }
  assert.deepEqual(b.ids.slice().sort(),a.ids.slice().sort())
}
test('the checklist distinguishes the ten-minute wait, work interval and actual release',()=>{
  const m=slip(tenMinutes()),{a,b,next}=countDesk(m,4)
  assert.deepEqual([a,b,next.start,next.time],[180,60,890,910])
  assert.match(paperText(m),/14:50-15:10 Check T1 READY 60 tumblers/)
  assert.equal(countDesk(m,5).b,120)
  assert.equal(countDesk(m,6).b,180)
  assert.equal(countDesk(m,7).b,0)
})
test('after the school leaves only the pending group can change its pickup',()=>{
  const m=slip(tenMinutes()),original=JSON.stringify(m)
  for(const late of [1,5,10,20,25]){
    const s=recover(m,4,{kind:'delay',at:890+late})
    assert.equal(s.tried,10)
    assert.deepEqual(s.stock,{a:180,b:60})
    assert.deepEqual(s.onTime.backup,{a:0,b:late<=20?60:120})
    assert.equal(s.later.pickup.why,'firm')
    assert.equal(s.later.time,930+late)
    for(const choice of ['later','onTime']){
      const n=revise(s,choice)
      assert.equal(n.time,840)
      assert.deepEqual(n.events.slice(0,4),m.events.slice(0,4))
      const firm=n.events.find(r=>r.why==='firm')
      assert.equal(firm.time,choice==='later'?930+late:930)
      assert.equal(n.events.filter(r=>r.why==='backup').length,choice==='later'?0:1)
      audit(m,n)
    }
  }
  assert.equal(JSON.stringify(m),original)
  const s=recover(m,4,{kind:'delay',at:895})
  assert.match(shiftNote(m,4,s),/Already out: New pickup 14:00/)
  assert.match(shiftNote(m,4,s),/15:30 to 15:35/)
  assert.throws(()=>revise(s,'guess'))
  assert.throws(()=>recover(m,4,{kind:'delay',at:889}))
})
test('a short crate stays counted exactly once in both recovery paths',()=>{
  const m=slip(tenMinutes()),r=recover(m,4,{kind:'count',qty:59})
  assert.deepEqual(r.stock,{a:180,b:119})
  assert.equal(r.later.time,950)
  assert.deepEqual(r.onTime.backup,{a:0,b:1})
  for(const opt of ['onTime','later']){
    const b=revise(r,opt)
    assert.equal(b.events[4].b,59)
    assert.equal(b.events.filter(x=>x.why==='release'&&x.id===3).length,1)
    audit(m,b)
    assert.throws(()=>recover(b,4,{kind:'count',qty:58}))
  }
  assert.throws(()=>recover(m,4,{kind:'count',qty:61}))
  assert.throws(()=>recover(m,4,{kind:'count',qty:-1}))
  assert.throws(()=>recover(m,1,{kind:'delay',at:880}))
})
test('one volunteer can count spares, then correct a second check without undoing the first',()=>{
  const m=slip(tenMinutes())
  const n=revise(recover(m,4,{kind:'count',qty:59}),'onTime')
  const s=recover(n,n.floor,{kind:'count',qty:58})
  assert.equal(s.onTime.backup.b,2)
  const v=revise(s,'onTime')
  assert.equal(v.notes.length,2)
  assert.equal(v.events.filter(r=>r.why==='backup').reduce((n,r)=>n+r.b,0),3)
  assert.equal(countDesk(v,v.floor).b,180)
  audit(m,v)
})
test('a time already missed cannot be rescued by creating stock',()=>{
  const m=slip(tenMinutes())
  const r=recover(m,4,{kind:'delay',at:940})
  assert.equal(r.onTime,null)
  assert.equal(r.later.time,980)
  assert.throws(()=>revise(r,'onTime'))
  audit(m,revise(r,'later'))
})
test('actual cup types handed over stay fixed even when another split would work',()=>{
  const job=type=>({type,qty:1,held:0,mins:10,at:720})
  const m=slip({...carterton(),a:1,b:1,qty:1,orders:[{time:730,a:1,b:1}],jobs:[job('b'),job('a')]})
  assert.deepEqual(m.draw,{a:0,b:1})
  const r=recover(m,2,{kind:'delay',at:721})
  assert.deepEqual(r.onTime.backup,{a:0,b:1})
  assert.equal(r.later.time,731)
  audit(m,revise(r,'later'))
  const check=recover(m,0,{kind:'opening',a:1,b:2})
  assert.equal(check.later,null)
  assert.equal(check.onTime.backup.a+check.onTime.backup.b,0)
  audit(m,revise(check,'onTime'))
})
