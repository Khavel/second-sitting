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
