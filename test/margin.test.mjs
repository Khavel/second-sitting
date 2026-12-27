import test from 'node:test'
import assert from 'node:assert/strict'
import {allIDs,carterton,tenMinutes} from '../src/model.mjs'
import {pieceMargin} from '../src/margin.mjs'
import {unpackDesk} from '../src/handoff.mjs'
import {recover,revise} from '../src/recovery.mjs'

const queue=[0,1,3,4,2,5,6]
test('60 becomes 59 in the fixed wait queue, with all seven losses replayable',()=>{
  const p=tenMinutes(),before=structuredClone(p)
  const {token,...result}=pieceMargin(p,queue)
  assert.deepEqual(result,{normal:60,protectedQty:59,threats:[0,1,3,4],tried:7})
  const m=unpackDesk(token)
  assert.deepEqual(m.p,before)
  assert.deepEqual(m.ids,queue)
  assert.deepEqual([m.time,m.n,m.draw],[840,59,{a:59,b:59}])
  const checked=[]
  for(const [i,row] of m.events.entries()){
    if(row.why!=='release')continue
    const change=recover(m,i,{kind:'count',qty:row.a+row.b-1})
    assert.deepEqual(change.onTime.backup,{a:0,b:0})
    assert.equal(change.onTime.swaps,0)
    const revised=revise(change,'onTime')
    assert.deepEqual(revised.ids,queue)
    assert.deepEqual(revised.events.map(r=>r.time),m.events.map(r=>r.time))
    assert.ok(revised.events.every(r=>r.leftA>=0&&r.leftB>=0))
    checked.push(row.id)
  }
  assert.deepEqual(checked,queue)
  assert.deepEqual(p,before)
})

test('listed order stays fixed even when a better one exists',()=>{
  const p=tenMinutes()
  assert.deepEqual(pieceMargin(p,allIDs(p)),{
    normal:0,protectedQty:-1,token:null,threats:[3],tried:7})
})

test('an already infeasible booking has no newly threatening losses',()=>{
  const p=tenMinutes()
  p.orders[0].b=241
  assert.deepEqual(pieceMargin(p,queue),{
    normal:-1,protectedQty:-1,token:null,threats:[],tried:7})
})

test('zero shelf stock can protect bookings without offering a loan',()=>{
  const p={...tenMinutes(),a:0,b:0,orders:[{time:930,a:119,b:119}]}
  assert.deepEqual(pieceMargin(p,queue),{
    normal:0,protectedQty:0,token:null,threats:[],tried:7})
})

test('one remaining set can shrink to zero, never producing a zero slip',()=>{
  const p=tenMinutes()
  p.orders[0].a=239
  assert.deepEqual(pieceMargin(p,queue),{
    normal:1,protectedQty:0,token:null,threats:[0,1],tried:7})
})

test('a partially held crate can lose another piece, a fully held one cannot',()=>{
  const p=tenMinutes()
  p.jobs[3].held=1
  p.jobs[5].held=60
  const {token,...result}=pieceMargin(p,queue)
  assert.deepEqual(result,{normal:59,protectedQty:58,threats:[3,4],tried:6})
  assert.deepEqual(unpackDesk(token).p,p)
})

test('request cap and shelf-only offers need no artificial reserve',()=>{
  const p={...tenMinutes(),qty:50}
  for(const jobs of [p.jobs,[]]){
    const plan={...p,jobs,orders:[{time:930,a:70,b:70}]}
    const {token,...result}=pieceMargin(plan,jobs.length?queue:[])
    assert.deepEqual(result,{normal:50,protectedQty:50,threats:[],tried:jobs.length})
    assert.equal(unpackDesk(token).n,50)
  }
})

// Independent check: try every possible loan and missing crate. At each
// booking deadline total the completed returns and subtract all pickups due.
function brute(p,ids,loss){
  let t=p.now
  const returns=ids.map(id=>{
    const j=p.jobs[id]
    t=Math.max(t,j.at)+j.mins
    return {time:t,type:j.type,n:j.qty-j.held-Number(id===loss)}
  })
  for(let n=Math.min(p.qty,p.a,p.b);n>=0;n--){
    const fits=p.orders.every(({time})=>['a','b'].every(type=>{
      let left=p[type]-n
      for(const row of returns)if(row.time<=time&&row.type===type)left+=row.n
      for(const o of p.orders)if(o.time<=time)left-=o[type]
      return left>=0
    }))
    if(fits)return n
  }
  return -1
}
test('independent enumeration checks unsorted pickups, ties and distinct bottlenecks',()=>{
  for(const x of [65,100,119,120])for(const y of [65,100,119,120]){
    for(const time of [910,930])for(const ids of [queue,[1,0,4,3,2,6,5]]){
      const p={...tenMinutes(),qty:75,orders:[
        {time:time,a:35,b:y},{time:860,a:x,b:0},{time:930,a:0,b:40}]}
      const normal=brute(p,ids)
      const losses=ids.map(id=>brute(p,ids,id))
      const protectedQty=Math.min(normal,...losses)
      const threats=ids.filter((id,i)=>losses[i]<normal)
      const {token,...result}=pieceMargin(p,ids)
      assert.deepEqual(result,{normal,protectedQty,threats,tried:ids.length})
      if(protectedQty>0)assert.equal(unpackDesk(token).n,protectedQty)
      else assert.equal(token,null)
    }
  }
})

test('reject flexible cups, single-item loans and malformed queues',()=>{
  assert.throws(()=>pieceMargin(carterton(),[0,1,2]),/paired/)
  assert.throws(()=>pieceMargin({...tenMinutes(),need:'a'},queue),/paired/)
  for(const ids of [undefined,null,[],[0,0,1,2,3,4,5],[0,1,2,3,4,5,7],Array(7)]){
    assert.throws(()=>pieceMargin(tenMinutes(),ids),/crate/)
  }
})
