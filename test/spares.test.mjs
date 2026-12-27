import test from 'node:test'
import assert from 'node:assert/strict'
import {packDesk,unpackDesk} from '../src/handoff.mjs'
import {recover,fitSpares,revise} from '../src/recovery.mjs'
import {carryShift,receiveShift} from '../src/checkpoint.mjs'

const crate=type=>({type,qty:60,at:840,mins:20,held:0})
const plan={v:1,kind:'sets',now:840,a:60,b:90,qty:60,need:'pair',
  orders:[{time:880,a:60,b:60}],jobs:[crate('a'),crate('b')]}
const slip=(p=plan,ids=p.jobs.map((_,i)=>i))=>unpackDesk(packDesk(p,ids,p.now,p.qty))
const delay=(m=slip(),at=845)=>recover(m,2,{kind:'delay',at})
const mixes=s=>s.options.map(o=>o.backup)

test('checking tumblers first keeps 14:40 with spare plates alone',()=>{
  const m=slip(),s=delay(m)
  assert.deepEqual(mixes(s),[{a:0,b:30},{a:60,b:0}])
  assert.deepEqual(s.options[0],s.onTime)
  assert.equal(s.later.time,885)
  const available={a:75,b:9}
  assert.deepEqual(fitSpares(s,available),s.options[1])
  const revised=revise(s,'onTime',available)
  assert.deepEqual(revised.events.slice(0,2),m.events.slice(0,2))
  assert.deepEqual(revised.events.slice(2).map(r=>[r.why,r.time,r.a,r.b]),[
    ['backup',845,60,0],['release',865,0,60],['firm',880,-60,-60],['release',885,60,0]
  ])
  const copy=receiveShift(carryShift(revised,revised.floor))
  assert.deepEqual(copy.manifest.events,revised.events)
  const held=receiveShift(carryShift(m,2,false,s.change))
  assert.deepEqual(mixes(held.preview),mixes(s))
  assert.deepEqual(revise(s,'onTime').ids,[0,1])
  assert.ok(!revise(s,'later').events.some(r=>r.why==='backup'))
})

test('insufficient, invalid and overdue supplies cannot authorise an on-time slip',()=>{
  const s=delay()
  for(const stock of [{a:0,b:0},{a:59,b:29}]){
    assert.equal(fitSpares(s,stock),null)
    assert.throws(()=>revise(s,'onTime',stock))
  }
  for(const stock of [null,{},[],{a:60},{a:'60',b:0},{a:-1,b:30},{a:60,b:0.5},
    {a:NaN,b:30},{a:Infinity,b:30},{a:39997,b:30},{a:60,b:39997}]){
    assert.throws(()=>fitSpares(s,stock))
    assert.throws(()=>revise(s,'onTime',stock))
  }
  const max={a:39996,b:39996}
  assert.deepEqual(fitSpares(s,max),s.onTime)
  const missed=delay(slip(),881)
  assert.deepEqual(missed.options,[])
  assert.equal(fitSpares(missed,max),null)
  assert.throws(()=>revise(missed,'onTime',max))
})

test('equal totals favour the printed order, duplicate and dominated mixes disappear',()=>{
  const p={...plan,b:60,jobs:[...plan.jobs,crate('b'),{...crate('a'),mins:45}]}
  const s=delay(slip(p,[1,0,2,3]))
  assert.deepEqual(mixes(s),[{a:60,b:0},{a:0,b:60}])
  assert.deepEqual(s.options.map(o=>o.swaps),[0,1])
  assert.deepEqual(fitSpares(s,{a:60,b:60}),s.options[0])
  const ok=delay(slip(p),840)
  assert.deepEqual(mixes(ok),[{a:0,b:0}])
  assert.deepEqual(fitSpares(ok,{a:0,b:0}),ok.onTime)
})

test('equal totals and swaps keep the first feasible queue encountered',()=>{
  const p={...plan,b:60,orders:[{time:896,a:60,b:60}],jobs:[
    {...crate('a'),held:60,mins:15},{...crate('a'),mins:21},crate('b')
  ]}
  // With 35 minutes left, [0,2,1] and [1,0,2] each save one crate.
  const s=delay(slip(p),861)
  assert.deepEqual(mixes(s),[{a:60,b:0},{a:0,b:60}])
  assert.deepEqual(s.options.map(o=>o.swaps),[1,1])
  assert.deepEqual(s.onTime.steps.map(r=>r.id),[0,2,1])
})

function* orders(ids){
  if(!ids.length){yield [];return}
  for(const id of ids)for(const tail of orders(ids.filter(i=>i!==id)))yield [id,...tail]
}

// Test every supply pair against cumulative demand at every booking. The
// opening recount leaves exactly one pair, already promised to the new pickup.
function reference(p,printed){
  const queues=Array.from(orders(printed),ids=>{
    let time=p.now,swaps=0
    const releases=ids.map((id,i)=>{
      for(const prev of ids.slice(0,i))if(printed.indexOf(prev)>printed.indexOf(id))swaps++
      const j=p.jobs[id]
      time=Math.max(time,j.at)+j.mins
      return {time,type:j.type,n:j.qty-j.held}
    })
    return {ids,swaps,releases}
  }).sort((x,y)=>x.swaps-y.swaps)
  const demand=(type,t)=>p.orders.reduce((n,r)=>n+(r.time<=t?r[type]:0),0)
  const options=[]
  for(let a=0;a<=demand('a',Infinity);a++)for(let b=0;b<=demand('b',Infinity);b++){
    if(options.some(o=>o.a<=a&&o.b<=b))continue
    const q=queues.find(({releases})=>p.orders.every(({time})=>{
      let x=a,y=b
      for(const r of releases)if(r.time<=time){
        if(r.type==='a')x+=r.n
        else y+=r.n
      }
      return x>=demand('a',time)&&y>=demand('b',time)
    }))
    if(q)options.push({a,b,swaps:q.swaps,ids:q.ids})
  }
  return options
}

test('seeded opening recounts match exhaustive supply and queue searches',()=>{
  let seed=8127,multiple=0
  const rand=n=>{seed=Math.imul(seed,1664525)+1013904223>>>0;return Math.floor(seed*n/2**32)}
  for(let i=0;i<60;i++){
    const jobs=Array.from({length:2+rand(4)},(_,j)=>({
      type:j%2?'a':'b',at:840+rand(4),mins:1+rand(4),qty:2+rand(3),held:rand(2)
    }))
    const ids=jobs.map((_,id)=>id).reverse()
    const bookings=Array.from({length:1+rand(3)},()=>({time:843+rand(8),a:1+rand(3),b:1+rand(3)}))
    const p={...plan,jobs,orders:bookings,qty:1,a:10,b:10}
    const s=recover(slip(p,ids),0,{kind:'opening',a:1,b:1})
    const expected=reference(p,ids)
    const actual=s.options.map(o=>({...o.backup,swaps:o.swaps,ids:o.steps.map(r=>r.id)}))
    assert.deepEqual([...actual].sort((x,y)=>x.a-y.a),expected,'trial '+i)
    assert.deepEqual(actual,[...actual].sort((x,y)=>x.a+x.b-y.a-y.b||x.swaps-y.swaps))
    for(const o of s.options)assert.deepEqual(fitSpares(s,o.backup),o)
    if(expected.length>1)multiple++
  }
  assert.ok(multiple>0)
})
