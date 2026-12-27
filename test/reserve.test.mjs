import test from 'node:test'
import assert from 'node:assert/strict'
import {tenMinutes,carterton,allIDs,tag} from '../src/model.mjs'
import {gridPlan,gridValues} from '../src/grid.mjs'
import {planReserve,testLosses,reserveReport,lastCheck} from '../src/reserve.mjs'
import {reserveView,fifthView} from '../src/reserve-view.mjs'
import {recover,revise} from '../src/recovery.mjs'
import {unpackDesk,countDesk} from '../src/handoff.mjs'
import {carryShift,receiveShift} from '../src/checkpoint.mjs'

test('the fifth check goes to a different crate for each short count',()=>{
  for(const loss of ['a','b'])for(const choice of ['a','b']){
    const c=lastCheck(loss,choice)
    assert.equal(c.selected.ok,loss===choice)
    assert.equal(c.selected.at,c.due.time)
    assert.deepEqual(c.work.map(r=>r.time),[860,880,905,925])
    assert.equal(c.work.filter(r=>r.count===59).length,1)
    assert.deepEqual(c.stock,loss==='a'?{a:179,b:180}:{a:180,b:179})
    assert.equal(c.selected[choice],loss===choice?239:240)
    assert.match(fifthView(c),loss===choice?/All 180 sets ready/:/One set short/)
  }
  assert.equal(lastCheck().selected,undefined)
  assert.throws(()=>lastCheck('x'))
})

test('no fixed order covers 60 on line 5512, both conditional branches do',()=>{
  const {p,report:r}=lastCheck()
  assert.deepEqual([r.fixedQty,r.flexQty,r.tried],[59,60,35])
  assert.deepEqual(r.best.ids.map(i=>tag(p,i)),['P1','P2','T1','T2','P3','T3','P4'])
  assert.deepEqual(r.rows.filter(c=>c.switchAt).map(c=>[tag(p,c.id),tag(p,c.switchAt.id),c.switchAt.at]),[['T1','T3',925],['T2','T3',925]])
  const original=testLosses(p,allIDs(p),60)
  assert.deepEqual(original.rows.filter(s=>!s.ok).map(s=>tag(p,s.id)),['T1','T2'])
  assert.match(reserveView(r,true),/15:25 · T3 before P3/)
  assert.match(reserveView(r,true),/Make 60-set slip/)
})

test('the actual desk honours all seven counts and passes on the confirmed working order',()=>{
  const r=lastCheck().report
  for(const row of r.rows){
    const slip=unpackDesk(r.token)
    const done=slip.events.findIndex(s=>s.why==='release'&&s.id===row.id)
    const opt=recover(slip,done,{kind:'count',qty:row.actual})
    const after=revise(opt,'onTime')
    assert.deepEqual(after.events.slice(0,done),slip.events.slice(0,done))
    assert.ok(after.events.every(s=>s.why!=='backup'&&s.leftA>=0&&s.leftB>=0))
    const firm=after.events.find(s=>s.why==='firm')
    assert.equal(firm.time,945)
    assert.deepEqual([firm.a,firm.b],[-180,-180])
    const copy=receiveShift(carryShift(after,after.floor))
    assert.deepEqual(copy.manifest.events,after.events)
    assert.doesNotThrow(()=>countDesk(copy.manifest,copy.manifest.events.length))
  }
})

test('no false flexibility when both remaining checks are needed in the school example',()=>{
  const p=tenMinutes(),r=reserveReport(p,60)
  assert.equal(r.best.uncovered.length,4)
  assert.deepEqual([r.fixedQty,r.flexQty,unpackDesk(r.token).n],[59,59,59])
  assert.ok(testLosses(p,r.best.ids,59).rows.every(x=>x.stays))
  assert.match(reserveView(r),/Make 59-set slip/)
  assert.doesNotMatch(reserveView(r),/Make 60-set slip/)
  assert.throws(()=>planReserve(carterton(),1))
  assert.throws(()=>planReserve(p,0))
  assert.throws(()=>planReserve({...p,orders:[{time:p.now,a:61,b:61}]},60))
})

test('one piece, zero spare sets and a crate with everything held back',()=>{
  const p={v:1,kind:'sets',need:'pair',a:1,b:2,qty:1,now:800,
    jobs:[{type:'a',at:800,qty:2,held:1,mins:10},{type:'a',at:800,qty:5,held:5,mins:3}],
    orders:[{time:810,a:1,b:1}]}
  const r=reserveReport(p,1)
  assert.equal(r.rows.length,1)
  assert.equal(r.rows[0].actual,0)
  assert.equal(r.token,null)
  assert.doesNotMatch(reserveView(r),/Make 0-set slip/)
  assert.equal(reserveReport({...p,a:2},1).fixedQty,1)
})

test('a different fixed start can sometimes avoid all replanning',()=>{
  const p=gridPlan(gridValues(7282)),r=reserveReport(p,30)
  assert.deepEqual([r.fixedQty,r.flexQty],[30,30])
  assert.ok(testLosses(p,allIDs(p),30).rows.some(s=>!s.ok))
  assert.ok(r.rows.every(s=>s.stays))
})

test('eight distinct crates and simultaneous bookings keep exact counts',()=>{
  const p=tenMinutes()
  p.jobs.push({...p.jobs[0]})
  p.jobs.forEach((j,i)=>j.qty+=i+1)
  p.orders.push({time:945,a:1,b:5},{time:945,a:1,b:1})
  assert.equal(reserveReport(p,60).tried,40320)
  p.orders[1].b=30
  assert.throws(()=>planReserve(p,60),/No starting order/)
})

// Independent small-instance oracle. Enumerate physical crates, including
// identical ones, and simulate stock separately at every deadline. After
// a missing item, allow only lists with the very same completed prefix.
function lists(rest){
  return rest.length?rest.flatMap(i=>lists(rest.filter(j=>j!==i)).map(q=>[i,...q])):[[]]
}
function possible(p,ids,loss=-1){
  for(const due of p.orders){
    let t=p.now,a=p.a-p.qty,b=p.b-p.qty
    for(const id of ids){
      const j=p.jobs[id]
      t=Math.max(t,j.at)+j.mins
      if(t>due.time)break
      const amount=j.qty-j.held-Number(loss===id)
      if(j.type==='a')a+=amount
      else b+=amount
    }
    for(const booking of p.orders)if(booking.time<=due.time){a-=booking.a;b-=booking.b}
    if(a<0||b<0)return false
  }
  return true
}
test('complete enumeration on 160 mixed orders agrees with the prefix and desk tests',()=>{
  let seed=81257,good=0,someMiss=0
  function rnd(mod){seed=(1664525*seed+1013904223)>>>0;return Math.floor(seed*mod/4294967296)}
  for(let k=0;k<160;k++){
    const p={v:1,kind:'sets',need:'pair',qty:1+rnd(3),now:0,a:3+rnd(5),b:3+rnd(5),
      jobs:Array.from({length:2+rnd(4)},()=>({type:rnd(2)?'a':'b',at:rnd(5),qty:1+rnd(3),held:rnd(2),mins:1+rnd(4)})),
      orders:Array.from({length:1+rnd(3)},()=>({a:1+rnd(2),b:rnd(3),time:rnd(12)}))}
    const schedules=lists(allIDs(p)).filter(q=>possible(p,q))
    if(!schedules.length){assert.throws(()=>planReserve(p,p.qty));continue}
    good++
    const best=reserveReport(p,p.qty)
    const results=schedules.map(q=>{
      let fx=0,rx=0
      for(const [i,id] of q.entries()){
        if(p.jobs[id].qty===p.jobs[id].held||possible(p,q,id))continue
        fx++
        if(!schedules.some(w=>q.slice(0,i+1).every((v,k)=>w[k]===v)&&possible(p,w,id)))rx++
      }
      return [rx,fx]
    })
    results.sort((u,v)=>u[0]-v[0]||u[1]-v[1])
    if(results.some(s=>s[1]))someMiss++
    assert.deepEqual([best.best.uncovered.length,best.best.exposed.length],results[0])
    assert.equal(best.fixed.exposed.length,Math.min(...results.map(z=>z[1])))
  }
  assert.ok(good>=40&&someMiss>=5)
})
