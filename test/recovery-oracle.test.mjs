import test from 'node:test'
import assert from 'node:assert/strict'
import {packDesk,unpackDesk} from '../src/handoff.mjs'
import {recover} from '../src/recovery.mjs'

// The original slip supplies only the facts of the shift. Rebuild the shelf
// from completed movements, then try every remaining crate sequence.
function* runs(jobs,free,rows=[]){
  if(!jobs.length){yield rows;return}
  for(const j of jobs){
    const time=Math.max(free,j.at)+j.mins
    const release={time,a:0,b:0,[j.type]:j.qty-j.held}
    yield* runs(jobs.filter(x=>x!==j),time,[...rows,release])
  }
}

function oracle(m,done,change){
  const next=m.events[done],stock={a:0,b:0},used=new Set()
  assert.equal(next.why,'release')
  for(const r of m.events.slice(0,done)){
    stock.a+=r.a
    stock.b+=r.b
    if(r.why==='release')used.add(r.id)
  }
  const free=change.kind==='count'?next.time:change.at
  if(change.kind==='count'){
    stock[m.p.jobs[next.id].type]+=change.qty
    used.add(next.id)
  }
  const jobs=m.p.jobs.filter((_,id)=>!used.has(id))
  const schedules=[...runs(jobs,free)]
  const pickups=m.events.slice(done).filter(r=>r.why==='extra'||r.why==='firm')
  // Independently check cumulative supply and demand up to every deadline.
  function fits(due,a,b){
    if(due.some(r=>r.time<free))return false
    return schedules.some(rows=>due.every(({time})=>{
      let x=stock.a+a,y=stock.b+b
      for(const row of [...rows,...due]){
        if(row.time<=time){x+=row.a;y+=row.b}
      }
      return x>=0&&y>=0
    }))
  }
  // Buy pieces one at a time, keeping every optimal mix for tie checking.
  const mixes=[]
  if(pickups.every(r=>r.time>=free)){
    const max=pickups.reduce((n,r)=>n-r.a-r.b,0)
    for(let n=0;n<=max&&!mixes.length;n++){
      for(let a=0;a<=n;a++)if(fits(pickups,a,n-a))mixes.push([a,n-a])
    }
    assert.ok(mixes.length)
  }
  const moves=[]
  if(!fits(pickups,0,0)){
    // After the last possible release, moving a pickup any further cannot help.
    const end=Math.max(free,...schedules.map(rows=>rows.at(-1)?.time??free))
    for(let delta=1;delta<=end-m.p.now&&!moves.length;delta++){
      for(const target of pickups){
        const time=target.time+delta
        const shifted=pickups.map(r=>r===target?{...r,time}:r)
        if(fits(shifted,0,0))moves.push([target.time,time])
      }
    }
  }
  return {mixes,moves}
}

function check(m,done,change){
  const {mixes,moves}=oracle(m,done,change)
  const {onTime,later}=recover(m,done,change)
  const context=JSON.stringify({p:m.p,ids:m.ids,n:m.n,time:m.time,done,change,mixes,moves})
  if(!mixes.length)assert.equal(onTime,null,context)
  else{
    assert.ok(onTime?.backup,context)
    const {a,b}=onTime.backup
    assert.ok(mixes.some(([x,y])=>a===x&&b===y),context+' got '+JSON.stringify({a,b}))
  }
  if(!moves.length)assert.equal(later,null,context)
  else{
    assert.ok(later,context)
    const {oldTime,time}=later
    assert.ok(moves.some(([x,y])=>oldTime===x&&time===y),context+' got '+JSON.stringify({oldTime,time}))
  }
  return {mixes,moves}
}

const crate=(type,at,qty=2,mins=2,held=0)=>({type,at,qty,mins,held})
const base={v:1,kind:'sets',now:600,a:1,b:1,qty:1,need:'pair',
  orders:[{time:602,a:2,b:0}],jobs:[crate('a',600)]}
const slip=(p,time=p.now,n=p.qty,ids=p.jobs.map((_,i)=>i))=>unpackDesk(packDesk(p,ids,time,n))

test('issued sets stay out and a short final crate cannot be processed again',()=>{
  const m=slip(base)
  assert.deepEqual(check(m,2,{kind:'count',qty:0}),{mixes:[[2,0]],moves:[]})
  assert.deepEqual(check(m,2,{kind:'delay',at:602}),{mixes:[[2,0]],moves:[[602,604]]})
  assert.deepEqual(check(m,2,{kind:'delay',at:603}),{mixes:[],moves:[[602,605]]})
})

test('fixed partial cup mix cannot switch to spare large cups after a short count',()=>{
  const p={...base,kind:'cups',need:'either',qty:5,a:0,b:4,
    jobs:[crate('a',600,3,2,1),crate('a',605,1)],orders:[{time:602,a:0,b:1}]}
  const m=slip(p,602,3)
  assert.deepEqual(m.draw,{a:2,b:1})
  assert.deepEqual(check(m,1,{kind:'count',qty:1}),{mixes:[[1,0]],moves:[[602,607]]})
  assert.deepEqual(check(m,1,{kind:'delay',at:603}),{mixes:[],moves:[]})
})

test('a late start can push the only replacement pickup past midnight',()=>{
  const m=slip({...base,now:1436,jobs:[crate('a',1436)],orders:[{time:1438,a:2,b:0}]})
  assert.deepEqual(check(m,2,{kind:'delay',at:1439}),{mixes:[],moves:[[1438,1441]]})
})

test('reordering remaining crates can avoid backup after the first short count',()=>{
  const m=slip({...base,jobs:[crate('a',600),crate('b',600),crate('a',600)],
    orders:[{time:604,a:2,b:0},{time:606,a:0,b:2}]})
  assert.deepEqual(check(m,2,{kind:'count',qty:0}),{mixes:[[0,0]],moves:[]})
})

test('100 seeded shifts each with a delayed start and a short count',()=>{
  let seed=68491
  const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/2**32*n)}
  const coverage=new Set()
  let accepted=0
  for(let trial=0;trial<2000&&accepted<100;trial++){
    const jobs=Array.from({length:1+rand(4)},()=>crate(rand(2)?'a':'b',600+rand(6),2+rand(3),1+rand(3),rand(2)))
    const ids=jobs.map((_,i)=>i)
    for(let i=ids.length-1;i>0;i--){
      const k=rand(i+1)
      ;[ids[k],ids[i]]=[ids[i],ids[k]]
    }
    let clock=600
    const times=ids.map(i=>clock=Math.max(clock,jobs[i].at)+jobs[i].mins)
    const orders=Array.from({length:1+rand(3)},()=>{
      const a=rand(3)
      return {time:times[rand(times.length)],a,b:a?rand(3):1+rand(2)}
    })
    const cups=rand(2),n=1+rand(3)
    const p={...base,kind:cups?'cups':'sets',need:cups?'either':'pair',qty:n+rand(2),
      jobs,orders,a:rand(5),b:rand(5)}
    let m
    try{m=slip(p,rand(2)?600:times[rand(times.length)],n,ids)}
    catch(e){
      if(e.message==='This queue cannot protect every pickup.')continue
      throw e
    }
    const releases=m.events.map((r,i)=>r.why==='release'?i:-1).filter(i=>i>=0)
    const done=releases[rand(releases.length)],next=m.events[done]
    coverage.add(p.need)
    coverage.add(n===p.qty?'full':'partial')
    coverage.add(orders.length===1?'one':'several')
    coverage.add(done===releases[0]?'first':'subsequent')
    check(m,done,{kind:'delay',at:next.start+1+rand(5)})
    check(m,done,{kind:'count',qty:rand(next.a+next.b)})
    accepted++
  }
  assert.equal(accepted,100)
  assert.deepEqual(coverage,new Set(['either','pair','full','partial','one','several','first','subsequent']))
})
