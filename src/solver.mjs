import {allIDs,validOrder,validatePlan,arriving} from './model.mjs'

const capacity=(need,a,b)=>need==='pair'?Math.min(a,b):need==='either'?a+b:need==='a'?a:b
export function split(need,n,availableA){
  if(need==='either'){
    const a=Math.max(0,Math.min(n,availableA))
    return {a,b:n-a}
  }
  return {a:need==='b'?0:n,b:need==='a'?0:n}
}

// A fixed queue has a unique earliest run. Intentionally idling while the
// front crate is in transit is allowed. Earlier completion never hurts stock.
export function runQueue(p,queue){
  let t=p.now
  return queue.map(id=>{
    const j=p.jobs[id],start=Math.max(t,j.at)
    t=start+j.mins
    return {id,start,time:t,a:j.type==='a'?j.qty-j.held:0,b:j.type==='b'?j.qty-j.held:0}
  })
}
function evaluateQueue(p,queue,orders){
  const steps=runQueue(p,queue)
  // Group all transactions within a minute. Release before withdrawal.
  // Drops only occur on firm pickup, so an offer first becomes feasible
  // either now or on a release minute.
  const balance=[{time:p.now,a:p.a,b:p.b}]
  let i=0,k=0
  while(i<steps.length||k<orders.length){
    const t=Math.min(steps[i]?.time??Infinity,orders[k]?.time??Infinity)
    const last=balance[balance.length-1]
    let {a,b}=last
    if(steps[i]?.time===t){a+=steps[i].a;b+=steps[i++].b}
    while(orders[k]?.time===t){a-=orders[k].a;b-=orders[k++].b}
    if(t===last.time){last.a=a;last.b=b}
    else balance.push({time:t,a,b})
  }
  // An extra collection removes a FIXED pair of amounts going forward.
  // The spare quantity is the minimum over the whole remaining timeline,
  // even when A and B have their bottlenecks at DIFFERENT times.
  let a=Infinity,b=Infinity,earliest=null,slot=null
  for(let m=balance.length-1;m>=0;m--){
    const row=balance[m]
    a=Math.min(a,row.a);b=Math.min(b,row.b)
    if(a>=0&&b>=0&&capacity(p.need,a,b)>=p.qty){
      earliest=row.time
      slot=split(p.need,p.qty,a)
    }
  }
  const gap=Math.max(0,-a)+Math.max(0,-b)
  const max=gap?-1:capacity(p.need,a,b)
  if(gap){earliest=null;slot=null}
  // If the current order fails, a hypothetical withdrawal still explains
  // precisely which stock goes negative. Never issue it as a valid handoff.
  const opening=balance[0]
  const displayedA=Math.min(opening.a,Math.max(a,p.qty-opening.b))
  const want=split(p.need,p.qty,displayedA)
  const offer=split(p.need,Math.max(0,Math.min(max,p.qty)),a)
  return {steps,balance,earliest,max,slot,gap,a,b,offer,want}
}
const byTime=p=>p.orders.slice().sort((x,y)=>x.time-y.time)
export function inspect(p,ids=allIDs(p)){
  validatePlan(p)
  return {...evaluateQueue(p,validOrder(p,ids),byTime(p)),ids:ids.slice()}
}
// Distinct job permutations, with equivalent crates always taken in listed
// order. Equal contributions, types, arrivals and desk times can be exchanged
// without changing either balance. The canonical order also minimises swaps.
export function ordersFor(p,visitor){
  const jobs=p.jobs
  const codes=jobs.map(j=>[j.type,j.qty-j.held,j.at,j.mins].join('/'))
  const prev=codes.map((s,i)=>codes.lastIndexOf(s,i-1))
  const ids=[]
  let count=0
  function visit(used,swaps) {
    if(ids.length===jobs.length){
      count++
      return visitor(ids,swaps)
    }
    let lower=0
    for(let i=0;i<jobs.length;i++){
      if(used&(1<<i))continue
      const prior=prev[i]
      if(i===0||prior<0||(used&(1<<prior))){
        ids.push(i)
        if(visit(used|(1<<i),swaps+lower))return true
        ids.pop()
      }
      lower++
    }
    return false
  }
  visit(0,0)
  return count
}
export function solve(p){
  validatePlan(p)
  const orders=byTime(p)
  let best=null,alternative=null
  const tried=ordersFor(p,(ids,swaps)=>{
    const test=evaluateQueue(p,ids,orders)
    if(!best||test.gap<best.gap||(test.gap===best.gap&&
        (test.max>best.max||(test.max===best.max&&swaps<best.swaps)))){
      best={...test,ids:ids.slice(),swaps}
    }
    if(test.earliest!==null&&(!alternative||test.earliest<alternative.earliest||
        (test.earliest===alternative.earliest&&swaps<alternative.swaps))){
      alternative={...test,ids:ids.slice(),swaps}
    }
    return false
  })
  // Prefer the fewest adjacent changes once the entire request fits.
  const pick=alternative&&(alternative.earliest===p.now||alternative.max===best.max)?alternative:best
  return {max:best.max,earliest:alternative?.earliest??null,pick,alternative,tried}
}

export function canFit(p){
  validatePlan(p)
  const orders=byTime(p)
  let possible=false
  ordersFor(p,ids=>{
    possible=evaluateQueue(p,ids,orders).max>=p.qty
    return possible
  })
  return possible
}

// Treat selected crates as one delivery. If they can arrive at any time
// without spoiling the promise, there is no relevant cutoff. Bringing them
// earlier cannot hurt, so binary search returns the exact last whole minute.
export function cutoff(p,ids){
  validatePlan(p)
  if(!ids.length||ids.some(i=>!p.jobs[i]))throw Error('Choose a delivery to test.')
  const test=t=>canFit(arriving(p,ids,t))
  let lo=p.now,hi=Math.max(...p.orders.map(o=>o.time))
  if(!test(lo))return {status:'impossible'}
  if(test(hi))return {status:'independent'}
  while(lo+1<hi){
    const next=Math.floor((lo+hi)/2)
    if(test(next))lo=next
    else hi=next
  }
  return {status:'limited',time:lo}
}

// Display every transaction even when the displayed order is a
// counterexample. Tied pickups are reconciled after any same-minute releases.
export function ledger(p,plan,when=p.now,draw=plan.want){
  const rows=[{time:p.now,why:'opening',a:p.a,b:p.b},
    ...plan.steps.map(s=>({...s,why:'release'})),
    ...p.orders.map((o,id)=>({id,time:o.time,why:'firm',a:-o.a,b:-o.b})),
    {time:when,why:'extra',a:-draw.a,b:-draw.b}
  ].sort((x,y)=>x.time-y.time)
  let a=0,b=0
  return rows.map(r=>({...r,leftA:a+=r.a,leftB:b+=r.b}))
}
