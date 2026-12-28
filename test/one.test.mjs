import test from 'node:test'
import assert from 'node:assert/strict'
import {oneCheck,oneShifts,asPairs,verifyOne} from '../src/one.mjs'
import {inspect} from '../src/solver.mjs'
const demo=(i=0,k=-1,loss=0)=>oneCheck(asPairs(oneShifts[i][0]),oneShifts[i][1],[9,9],5,k,loss)
test('checking the smaller record can cover 57 with no C6 release',()=>{
  const base=demo(),clean=demo(0,0),other=demo(0,1)
  assert.deepEqual(base.values,[48,48,57,48])
  assert.equal(base.pick,0)
  assert.equal(other.result.offer,48)
  assert.equal(clean.result.offer,57)
  assert.ok(!clean.result.steps.some(x=>x.id===5&&x.time<=852))
  assert.equal(clean.result.plan.now,785)
  assert.equal(demo(0,0,9).result.offer,48)
})
test('unverified losses do not change the witnessed queue',()=>{
  for(let loss=0;loss<=9;loss++){
    const {plan,ids,offer}=demo(0,0,loss).result
    for(let n=0;n<=9;n++){
      const p=structuredClone(plan)
      p.jobs[5].held-=n
      assert.ok(inspect(p,ids).max>=offer)
    }
  }
})
test('paying for a source check can destroy the current offer',()=>{
  const other=demo(1)
  assert.deepEqual(other.values,[48,19,20,19])
  assert.equal(other.pick,-1)
})
test('unknowns and impossible timing stay out of an offer',()=>{
  const p=asPairs(oneShifts[0][0])
  for(const args of [[[1,1],[9,9],5],[[1,5],[0,9],5],[[1,5],[99,9],5],[[1,5],[9,9],73],[[1,5],[9,9],5,0,10],[[0,5],[1,1],1.2]])
    assert.throws(()=>oneCheck(p,...args))
  p.orders.unshift({time:785,a:100,b:93})
  assert.equal(oneCheck(p,[1,5],[9,9],5).values[0],-1)
})
test('the numeric cross-check withholds the answer and rejects disagreement',async()=>{
  const r=demo(0,0)
  const reply=values=>async(url,request)=>{
    assert.match(url,/\/verify$/)
    assert.equal(request.credentials,'omit')
    assert.match(request.body,/^[-0-9,\[\]]+$/)
    const [sheet,meta]=JSON.parse(request.body)
    assert.equal(sheet.length,7)
    assert.deepEqual(meta,[1,5,9,9,5,0,0])
    return {ok:true,json:async()=>values}
  }
  assert.equal(await verifyOne(r,reply([48,48,57,48,57,57,5040])),5040)
  for(let i=0;i<7;i++){
    const wrong=[48,48,57,48,57,57,5040]
    wrong[i]--
    assert.equal(await verifyOne(r,reply(wrong)),0)
  }
  await assert.rejects(verifyOne(r,reply([])))
  await assert.rejects(verifyOne(r,async()=>({ok:false})))
})

import {checkSlip,unpackDesk,paperText,countDesk} from '../src/handoff.mjs'
import {carryShift,receiveShift} from '../src/checkpoint.mjs'
import {recover,revise,shiftNote,queueInstruction} from '../src/recovery.mjs'
import {readFileSync} from 'node:fs'

test('57 at 13:05 travels with the count, the floor and the selected order',()=>{
  const calc=demo(0,0),m=checkSlip(calc,true)
  assert.equal(m.time,785)
  assert.equal(m.n,57)
  assert.deepEqual(m.ids,calc.result.ids)
  assert.deepEqual(m.records,['Practice only · Source check 13:00–13:05 · 5 min','C2 / P1 checked · 55 of 55 plates','C6 / T3 unverified · plan for 63 of 72 (up to 9 fewer) tumblers'])
  assert.deepEqual(unpackDesk(m.key),m)
  assert.equal(m.events.find(r=>r.why==='release'&&r.id===5).b,63)
  for(const note of m.records)assert.ok(paperText(m).includes(note))
  const {manifest,done}=receiveShift(carryShift(m,2))
  assert.equal(done,2)
  assert.deepEqual(manifest.records,m.records)
  assert.deepEqual([countDesk(manifest,2).a,countDesk(manifest,2).b],[51,36])
  assert.match(shiftNote(manifest,done),/63 of 72/)
  const revised=revise(recover(manifest,done,{kind:'shelf',a:51,b:36,at:785}),'onTime')
  const copy=receiveShift(carryShift(revised,revised.floor))
  assert.deepEqual(copy.manifest.records,m.records)
  assert.equal(copy.manifest.events.filter(r=>r.why==='extra').length,1)
  assert.equal(copy.manifest.time,785)
})
test('skipping transfers both floors at the original time, a partial count charges once',()=>{
  const skip=checkSlip(demo(1)),other=checkSlip(demo(0,0,3))
  assert.equal(skip.n,48)
  assert.equal(skip.p.now,780)
  assert.equal(skip.records.filter(r=>r.includes('unverified')).length,2)
  assert.equal(other.n,54)
  assert.equal(other.p.now,785)
  assert.match(other.records[1],/52 of 55/)
  for(const k of [0,1])for(const loss of [0,1,5,9]){
    const calc=demo(0,k,loss),slip=checkSlip(calc)
    assert.deepEqual(slip.p,calc.result.plan)
    assert.equal(slip.records.filter(r=>r.includes('unverified')).length,1)
    assert.equal(slip.records.filter(r=>r.includes('Practice')).length,0)
  }
})
test('a short booking or broken source descriptor cannot produce a releasable slip',()=>{
  const calc=demo(0,0),key=checkSlip(calc).key.split('.r')[0]
  for(const suffix of ['1-1-9-9-5-1-0-0','1-5-9-9-5-1-15-0','1-5-9-9-5-1-0-0-extra','1-5-9-9-5-1-0-9','1-5-9-9-5-1-0-0.r0','1-5-9-9-5-0-1-0'])
    assert.throws(()=>unpackDesk(key+'.r'+suffix))
  calc.result.offer=0
  assert.throws(()=>checkSlip(calc))
})
test('the printed queue and revised timing are distinct in both the card and the notes',()=>{
  const data=JSON.parse(readFileSync(new URL('../study/raw/handover.json',import.meta.url)))
  for(const cases of Object.values(data))for(const h of Object.values(cases)){
    if(!h.token)continue
    const {manifest:m,done}=receiveShift(h.token)
    const [clock,a,b]=h.recount
    const r=recover(m,done,{kind:'shelf',a,b,at:780+Number(clock.slice(3))})
    const notes=shiftNote(m,done,r)
    if(!r.onTime||r.onTime.backup.a+r.onTime.backup.b>0){
      assert.doesNotMatch(notes,/Keep the printed order/)
    }else if(!r.early){
      const same=r.onTime.steps.every((x,j)=>x.id===r.ids[j])
      assert.ok(notes.includes(queueInstruction(r)))
      assert.equal(notes.includes('Keep the printed order'),same)
      if(h===data.O[12])assert.match(notes,/Keep the printed order\. Start T1 at 13:21\. No extra pieces needed\./)
      if(h===data.O[9])assert.match(notes,/Use the revised order\. Start P2 at 13:12/)
    }
  }
})
