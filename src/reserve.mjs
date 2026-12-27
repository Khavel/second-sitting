import {validatePlan,tag} from './model.mjs'
import {ordersFor,runQueue} from './solver.mjs'
import {packDesk,unpackDesk} from './handoff.mjs'
import {recover} from './recovery.mjs'
import {gridPlan,gridValues} from './grid.mjs'

// A loss affects its own type from its release onward. Mark every usable
// crate of that type already released by a tight pickup. An earlier
// negative means the order fails even without the loss.
function exposedCrates(p,orders,ids,n){
  const steps=runQueue(p,ids)
  let a=p.a-n,b=p.b-n,i=0,releasedA=0,releasedB=0,risk=0
  for(const order of orders){
    while(i<steps.length&&steps[i].time<=order.time){
      const step=steps[i++]
      if(step.a){a+=step.a;releasedA|=1<<step.id}
      if(step.b){b+=step.b;releasedB|=1<<step.id}
    }
    a-=order.a;b-=order.b
    if(a<0||b<0)return -1
    if(!a)risk|=releasedA
    if(!b)risk|=releasedB
  }
  return risk
}

// One policy must begin the same way regardless of which piece will be
// missing. A different suffix becomes available only when that crate clears.
// A prefix is recoverable if some feasible continuation with EXACTLY that
// prefix keeps one extra piece of the affected type at all later pickups.
// Entries 1..8 in base nine encode ordered prefixes without collisions.
export function planReserve(p,n){
  validatePlan(p)
  if(p.need!=='pair'||!Number.isInteger(n)||n<1||n>p.qty||n>Math.min(p.a,p.b))throw Error('Choose a feasible immediate set offer.')
  return reserveSearch(p,n)
}

// With no surplus left, check whether even the original commitments
// survive one loss. Nothing is issued in this branch.
export function bookingExposed(p){
  validatePlan(p)
  return reserveSearch(p,0).best.uncovered.length>0
}
function reserveSearch(p,n){
  const orders=p.orders.slice().sort((x,y)=>x.time-y.time)
  const safe=new Set(),feasible=[]
  const tried=ordersFor(p,(ids,swaps)=>{
    const risk=exposedCrates(p,orders,ids,n)
    if(risk<0)return
    feasible.push({ids:ids.slice(),risk,swaps})
    let prefix=0
    for(const id of ids){
      prefix=prefix*9+id+1
      if(!(risk&(1<<id)))safe.add(prefix)
    }
  })
  if(!feasible.length)throw Error('No starting order can cover that many sets.')
  let best=null,fixed=null
  for(const candidate of feasible){
    const {ids,risk,swaps}=candidate
    const exposed=[],uncovered=[]
    let prefix=0
    for(const id of ids){
      prefix=prefix*9+id+1
      if(risk&(1<<id)){
        exposed.push(id)
        if(!safe.has(prefix))uncovered.push(id)
      }
    }
    const a=exposed.length,b=uncovered.length
    if(!fixed||a<fixed.exposed.length||a===fixed.exposed.length&&swaps<fixed.swaps)fixed={ids,exposed,swaps}
    if(!best||b<best.uncovered.length||b===best.uncovered.length&&
       (a<best.exposed.length||a===best.exposed.length&&swaps<best.swaps))best={ids,exposed,uncovered,swaps}
  }
  // With paired loans, withholding one set covers any one-piece loss on
  // every feasible queue. Test the offered amount first, never add to it.
  const fixedQty=n-Number(fixed.exposed.length>0),flexQty=n-Number(best.uncovered.length>0)
  return {n,tried,feasible:feasible.length,fixed,best,fixedQty,flexQty}
}

// Verify the proposed branches on the actual desk. No advance hint is sent
// to the desk slip. It observes the count at the scheduled finish.
export function testLosses(p,ids,n){
  const token=packDesk(p,ids,p.now,n)
  const slip=unpackDesk(token)
  const rows=[]
  for(const [done,r] of slip.events.entries()){
    if(r.why!=='release'||r.a+r.b===0)continue
    const result=recover(slip,done,{kind:'count',qty:r.a+r.b-1})
    const stays=result.printed.backup.a+result.printed.backup.b===0
    const ok=result.onTime.backup.a+result.onTime.backup.b===0
    const tail=result.onTime.steps
    const remaining=slip.events.slice(done+1).filter(x=>x.why==='release')
    const change=tail.findIndex((s,i)=>s.id!==remaining[i].id)
    const switchAt=!ok||change<0?null:{id:tail[change].id,instead:remaining[change].id,at:tail[change].start}
    rows.push({id:r.id,at:r.time,actual:r.a+r.b-1,stays,ok,switchAt,tail})
  }
  return {token,slip,rows}
}

export function reserveReport(p,n){
  const plan=planReserve(p,n)
  const check=testLosses(p,plan.best.ids,n)
  if(check.rows.filter(r=>!r.ok).map(r=>r.id).join()!==plan.best.uncovered.join()||
     check.rows.filter(r=>!r.stays).map(r=>r.id).join()!==plan.best.exposed.join())throw Error('Recheck the proposed order with the desk.')
  const token=plan.flexQty?packDesk(p,plan.best.ids,p.now,plan.flexQty):null
  return {p,...plan,rows:check.rows,slip:check.slip,token}
}

// The demonstration uses a real line in the synthetic sweep. Take its
// computed first four checks, then let the visitor try either fifth crate.
// Both choices include all pickup, timing and stock constraints of line 5512.
export function lastCheck(loss='b',choice=''){
  if(!['a','b'].includes(loss)||!['','a','b'].includes(choice))throw Error('Choose plates or tumblers.')
  const line=5512,p=gridPlan(gridValues(line)),due=p.orders[0]
  const report=reserveReport(p,p.qty)
  const steps=runQueue(p,report.best.ids)
  const first=steps.slice(0,4)
  const affected=first.filter(s=>p.jobs[s.id].type===loss).at(-1)
  const work=first.map(s=>({...s,missing:s===affected,count:s.a+s.b-Number(s===affected)}))
  const stock={a:p.a-p.qty,b:p.b-p.qty}
  for(const r of work)stock[p.jobs[r.id].type]+=r.count
  const time=first.at(-1).time
  const options=['a','b'].map(type=>{
    const id=steps.slice(4).find(s=>p.jobs[s.id].type===type).id
    const s=runQueue({...p,now:time},[id])[0]
    const a=stock.a+(s.time<=due.time?s.a:0),b=stock.b+(s.time<=due.time?s.b:0)
    return {type,id,label:tag(p,id),at:s.time,qty:s.a+s.b,a,b,ok:a>=due.a&&b>=due.b}
  })
  return {line,p,due,report,work,stock,time,loss,choice,options,selected:options.find(o=>o.type===choice)}
}
