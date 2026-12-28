import {hh,tag} from './model.mjs'
import {ordersFor,runQueue} from './solver.mjs'
import {countDesk,taskName,pieces} from './handoff.mjs'

// A slip has only commitments. Once anything leaves, the new loan cannot
// silently become a smaller, different or later offer. Keep the whole prefix.
const isPickup=r=>r.why==='extra'||r.why==='firm'
const totalStock=s=>s.a+s.b
const namedPickup=(p,r)=>r.why==='extra'?'New pickup':taskName(p,r)
const receipt=(p,r)=>pieces(p,Math.abs(r.a),Math.abs(r.b))
const checkedInt=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi
function lockPrefix(m,done,change){
  const check=countDesk(m,done),r=check.next
  if(!r||!change||done<(m.floor||0))throw Error('Use the current unchecked line.')
  let from=r.time
  const prefix=m.events.slice(0,done)
  let note
  if(change.kind==='shelf'){
    if(!done||!m.events.slice(done).some(isPickup))throw Error('Use an open shift with a pickup remaining.')
    if(!checkedInt(change.at,prefix.at(-1).time,2879))throw Error('Use the actual restart, after the last completed line.')
    if(![change.a,change.b].every(n=>checkedInt(n,0,999999)))throw Error('Enter two whole shelf counts.')
    if(change.a>check.a||change.b>check.b)throw Error('Surplus on shelf. Verify the copy and set unexpected pieces aside. Count only known stock.')
    from=change.at
    const a=change.a-check.a,b=change.b-check.b
    prefix.push({why:'shelf',a,b,time:from,leftA:change.a,leftB:change.b})
    note=hh(from)+' · '+(a||b?'Shelf short by '+pieces(m.p,-a,-b)+'.':'Shelf matches.')+' Counted '+pieces(m.p,change.a,change.b)+'.'
  }else if(change.kind==='delay'&&r.why==='release'){
    const earliest=Math.max(r.start,prefix.at(-1)?.time??m.p.now)
    if(!checkedInt(change.at,earliest,Math.max(1439,earliest+90))||change.at>=2160)throw Error('Choose a valid time when the station is free.')
    from=change.at
    note=hh(from)+' · Station free before '+tag(m.p,r.id)+'.'
  }else if((change.kind==='count'||change.kind==='finish')&&r.why==='release'){
    if(change.kind==='finish'){
      if(!checkedInt(change.at,r.time,Math.min(2879,r.time+180)))throw Error('Use the scheduled finish or up to 180 minutes later, by the end of tomorrow.')
      from=change.at
    }
    if(!checkedInt(change.qty,0,r.a+r.b))throw Error('Count only the cleared pieces, up to '+(r.a+r.b)+'.')
    const type=m.p.jobs[r.id].type
    const row={...r,time:from,[type]:change.qty,corrected:true}
    if(change.kind==='finish'){row.leftA=check.a+row.a;row.leftB=check.b+row.b}
    if(from!==r.time)row.was=r.time
    prefix.push(row)
    note=tag(m.p,r.id)+' cleared '+change.qty+' of '+(r.a+r.b)+' at '+hh(from)+(from===r.time?'':' instead of '+hh(r.time))+'.'
  }else if(change.kind==='opening'&&r.why==='opening'){
    if(![change.a,change.b].every(n=>checkedInt(n,0,9999)))throw Error('Enter whole counts from 0 to 9,999.')
    prefix.push({...r,a:change.a,b:change.b,corrected:true})
    note='Opening count corrected at '+hh(from)+'.'
  }else throw Error('Stop for a recount. Only stock checks and unstarted crates can be recalculated here.')
  let a=0,b=0
  for(const row of prefix){a+=row.a;b+=row.b}
  const rest=m.events.slice(change.kind==='shelf'?done:prefix.length)
  const ids=rest.filter(x=>x.why==='release').map(x=>x.id)
  const pickups=rest.filter(isPickup)
  return {prefix,from,stock:{a,b},ids,pickups,note}
}

// Merge releases with all outstanding pickups. For each type a backup must
// cover its most negative balance. For one agreed deferral the original
// balance improves ONLY between the old and new times, and by EXACTLY the
// fixed contents of that pickup. This gives a finite exact test: the pickup
// must cover both deficits, precede every shortage and move to at least the
// first feasible instant after the last shortage.
function assessTail(state,steps){
  const {stock,pickups,from}=state
  let a=stock.a,b=stock.b,i=0,j=0,first=null,resume=from,da=0,db=0
  while(i<steps.length||j<pickups.length){
    const t=Math.min(steps[i]?.time??Infinity,pickups[j]?.time??Infinity)
    if(steps[i]?.time===t){a+=steps[i].a;b+=steps[i++].b}
    while(pickups[j]?.time===t){a+=pickups[j].a;b+=pickups[j++].b}
    if(a<0||b<0){
      if(first===null)first=t
      da=Math.max(da,-a);db=Math.max(db,-b)
      resume=null
    }else if(resume===null)resume=Math.max(t,from)
  }
  return {first,resume,backup:{a:da,b:db}}
}
// Time the first outstanding collection, pooling promises at the same minute.
// assessTail has already checked that all later commitments remain feasible.
function readyForNext(s,steps){
  let {a,b}=s.stock
  for(const r of s.pickups){
    if(r.time!==s.pickups[0].time)break
    a+=r.a;b+=r.b
  }
  if(a>=0&&b>=0)return s.from
  for(const r of steps){
    a+=r.a;b+=r.b
    if(a>=0&&b>=0)return r.time
  }
  throw Error('The remaining stock cannot cover the pickup.')
}
export function recover(m,done,change){
  const s=lockPrefix(m,done,change)
  const jobs=s.ids.map(id=>m.p.jobs[id])
  const p={now:s.from,jobs}
  const overdue=s.pickups.filter(r=>r.time<s.from)
  let onTime=null,later=null,printed=null,early=null,buffer=null
  // Two plans can be incomparable. Extra plates may free the station for
  // tumblers. Discard a mix only when another needs no more of EITHER item.
  let options=[]
  const tried=ordersFor(p,(queue,swaps)=>{
    const steps=runQueue(p,queue)
    if(steps.at(-1)?.time>2879)throw Error('The remaining crates run past tomorrow. Check the shift with the organiser.')
    const {first,resume,backup}=assessTail(s,steps)
    if(swaps===0)printed={first,backup}
    const gap=totalStock(backup)
    const keep=()=>({swaps,steps:steps.map(r=>({...r,id:s.ids[r.id],why:'release'}))})
    if(!gap&&!overdue.length&&s.pickups.length){
      const ready=readyForNext(s,steps)
      // Minimise disruption subject to a five-minute margin. Break ties by readiness.
      if(ready<=s.pickups[0].time-5&&(!buffer||swaps<buffer.swaps||swaps===buffer.swaps&&ready<buffer.ready))
        buffer={...keep(),ready,backup,first}
      if(!early||ready<early.ready||ready===early.ready&&swaps<early.swaps)
        early={...keep(),ready,backup,first}
    }
    if(!overdue.length&&!options.some(o=>
      o.backup.a<=backup.a&&o.backup.b<=backup.b&&
      (o.backup.a<backup.a||o.backup.b<backup.b||o.swaps<=swaps))){
      options=options.filter(o=>o.backup.a<backup.a||o.backup.b<backup.b)
      const option={...keep(),backup,first}
      options.push(option)
      if(!onTime||gap<totalStock(onTime.backup)||gap===totalStock(onTime.backup)&&swaps<onTime.swaps)onTime=option
    }
    if(resume===null||overdue.length>1||onTime&&totalStock(onTime.backup)===0)return false
    for(const pickup of s.pickups){
      if(overdue.length&&pickup!==overdue[0])continue
      if(first!==null&&pickup.time>first)continue
      if(backup.a> -pickup.a||backup.b> -pickup.b||resume<=pickup.time)continue
      const delay=resume-pickup.time
      if(!later||delay<later.delay||delay===later.delay&&swaps<later.swaps){
        later={...keep(),pickup,oldTime:pickup.time,time:resume,delay}
      }
    }
    return false
  })
  if(onTime&&!totalStock(onTime.backup))later=null
  options.sort((x,y)=>totalStock(x.backup)-totalStock(y.backup)||x.swaps-y.swaps)
  if(early){
    onTime.ready=readyForNext(s,onTime.steps)
    if(early.ready>=onTime.ready)early=null
  }
  return {...s,original:m,done,tried,onTime,early,buffer,options,later,printed,change:{...change}}
}

// Up to four fixed pickups of <= 9,999 per type. Surplus stock stays
// outside the slip. Only the exact mix a volunteer confirms is recorded.
export function fitSpares(result,available){
  if(!available||typeof available!=='object'||Array.isArray(available)||
     ![available.a,available.b].every(n=>checkedInt(n,0,39996)))throw Error('Use whole extra counts from 0 to 39,996.')
  return result.options.find(o=>o.backup.a<=available.a&&o.backup.b<=available.b)||null
}

// The display and the accepted slip use exactly the same queue and counts.
// The display has no key, acknowledgement, lock or handover journal.
function itinerary(result,pick){
  const {original:m,prefix,pickups,from}=result
  const events=prefix.slice()
  if(pick.backup&&totalStock(pick.backup))events.push({time:from,why:'backup',...pick.backup})
  const floor=events.length
  const out=pickups.map(r=>r===pick.pickup?{...r,time:pick.time,was:r.time}:r)
  events.push(...[...pick.steps,...out].sort((a,b)=>a.time-b.time))
  let a=0,b=0,last=m.p.now
  const rows=events.map(r=>{
    a+=r.a;b+=r.b
    if(a<0||b<0||r.time<last)throw Error('This change cannot protect the remaining pickups.')
    last=r.time
    return {...r,leftA:a,leftB:b}
  })
  const ids=rows.filter(r=>r.why==='release').map(r=>r.id)
  if(ids.length!==m.p.jobs.length||new Set(ids).size!==ids.length)throw Error('Crate list changed.')
  const waits=pick.steps.flatMap((step,i)=>{
    const t=pick.steps[i-1]?.time??from
    return step.start>t?[{id:step.id,from:t,until:step.start}]:[]
  })
  return {events:rows,waits,ids,floor}
}
export function proposedOrder(result,available,early=false){
  const pick=early==='buffer'?result.buffer:early?result.early:fitSpares(result,available)
  if(!pick)return null
  const {events,waits}=itinerary(result,pick)
  return {p:result.original.p,events,waits,backup:pick.backup}
}
// Only confirmation produces a new slip that can be transferred.
export function revise(result,choice,available=undefined){
  const {original:m,from,note}=result
  const pick=choice==='buffer'?result.buffer:choice==='early'?result.early:choice==='onTime'?(available===undefined?result.onTime:fitSpares(result,available)):choice==='later'?result.later:null
  if(!pick)throw Error('That recovery option is unavailable.')
  const {events:rows,ids,waits,floor}=itinerary(result,pick)
  const message=choice==='later'?namedPickup(m.p,pick.pickup)+' agreed to '+hh(pick.time)+' instead of '+hh(pick.oldTime)+'.':
    totalStock(pick.backup)?receipt(m.p,pick.backup)+' counted as extra ready stock at '+hh(from)+'.':'All pickup times kept.'
  const why=result.early?' '+(choice==='buffer'?'Five-minute buffer':choice==='early'?'Most time to spare':'Fewest changes')+' · Ready '+hh(pick.ready)+' for '+hh(result.pickups[0].time)+'.':''
  const notes=[...(m.notes||[]),note+' '+message+why]
  const c=result.change,values=c.kind==='shelf'?[4,c.a,c.b,c.at]:c.kind==='opening'?[0,c.a,c.b]:c.kind==='delay'?[1,c.at]:c.kind==='finish'?[3,c.at,c.qty]:[2,c.qty]
  // Preserve the original journal format for the preferred plan and
  // deferrals. An alternative stores only the two actual counted additions.
  const decision=choice==='buffer'?3:choice==='early'?2:choice==='later'?1:pick===result.onTime?0:[pick.backup.a,pick.backup.b]
  const journal=[...(m.journal||[]),[result.done,values,decision]]
  return {...m,events:rows,time:rows.find(r=>r.why==='extra').time,ids,waits,floor,notes,journal}
}

export function queueInstruction(s){
  const steps=s.onTime.steps,first=steps[0]
  if(!first)return 'No extra pieces needed. Use the shelf count.'
  const same=steps.every((r,i)=>r.id===s.ids[i])
  return (same?'Keep the printed order.':'Use the revised order.')+' Start '+tag(s.original.p,first.id)+' at '+hh(first.start)+'. No extra pieces needed.'
}
export function shiftNote(m,done,result=null){
  const p=m.p,s=countDesk(m,done),stock=result?.stock??s
  const prefix=result?.prefix??m.events.slice(0,done)
  const out=prefix.filter(isPickup)
  const outstanding=result?.pickups??m.events.slice(done).filter(isPickup)
  const row=r=>namedPickup(p,r)+' '+hh(r.time)+' / '+receipt(p,r)
  const lines=['SECOND SITTING | '+(result?'ON HOLD / options only':'DESK SUMMARY'),
    'Local times. Verify the date and latest copy.',...(m.records||[]),...(m.notes||[])]
  if(result)lines.push(result.note)
  lines.push('Shelf: '+(prefix.length?pieces(p,stock.a,stock.b):'unconfirmed'),
    'Already out: '+(out.map(row).join(' | ')||'none'),
    'Still owed: '+(outstanding.map(row).join(' | ')||'none'))
  if(result){
    const {onTime,later}=result
    if(result.early)for(const opt of queueChoices(result,true))lines.push(opt.name+' / ready '+hh(opt.ready)+' / '+opt.queue)
    if(onTime&&totalStock(onTime.backup)){
      lines.push('Keep all times with one of these extra stock options. Count only one, in addition to the shelf.')
      for(const o of result.options)lines.push('- '+receipt(p,o.backup)+' ready at '+hh(result.from)+
        (o.steps.length?' / queue '+o.steps.map(r=>tag(p,r.id)).join(' → '):''))
    }else if(onTime&&!result.early)lines.push(queueInstruction(result))
    else if(!onTime)lines.push('An unchecked pickup time has passed.')
    if(later)lines.push('Or ask '+namedPickup(p,later.pickup)+' to move from '+hh(later.oldTime)+' to '+hh(later.time)+'. No change until agreed.')
    if(!later&&(!onTime||totalStock(onTime.backup)))lines.push('A single agreed delay cannot solve this without extra pieces.')
  }else if(s.next){
    lines.push('Next: '+taskName(p,s.next)+' '+(s.next.why==='release'?hh(s.next.start)+'-':'')+hh(s.next.time)+' / '+receipt(p,s.next))
  }
  return lines.join('\n')
}

// This is also the plain-text decision aid used for the paired worksheet test.
// Count only releases cleared at or before the first outstanding pickup.
export function bufferIndex(s){
  if(!s?.early)return 0
  if(!s.buffer)return 1
  const same=p=>p.steps.every((r,i)=>r.id===s.buffer.steps[i].id)
  return same(s.onTime)?0:same(s.early)?1:2
}
export function queueChoices(s,includeBuffer=false){
  if(!s.early)return []
  const due=s.pickups[0].time,p=s.original.p
  const picks=[s.onTime,s.early]
  if(includeBuffer&&bufferIndex(s)===2)picks.push(s.buffer)
  return picks.map((pick,i)=>{
    const at=pick.steps.filter(r=>r.time<=due).reduce((v,r)=>({a:v.a+r.a,b:v.b+r.b}),s.stock)
    return {name:i===2?'Five-minute buffer':i?'Most time to spare':'Fewest changes',swaps:pick.swaps,ready:pick.ready,
      margin:due-pick.ready,stock:pieces(p,at.a,at.b),queue:pick.steps.map(r=>tag(p,r.id)).join(' → ')}
  })
}
export function shelfBrief(s){
  const p=s.original.p, due=s.pickups[0]
  if(!due||s.change.kind!=='shelf')throw Error('Choose a shelf check with a pickup remaining.')
  const safe=s.onTime&&!totalStock(s.onTime.backup)
  const printed=runQueue({now:s.from,jobs:p.jobs},s.ids)
  const totals=steps=>steps.reduce((stock,r)=>r.time<=due.time?{a:stock.a+r.a,b:stock.b+r.b}:stock,s.stock)
  const before=totals(printed), sequence=safe?s.onTime.steps:printed
  const label=steps=>steps.map(r=>tag(p,r.id)).join(' → ')
  const counts=v=>pieces(p,v.a,v.b)
  const same=label(printed)===label(sequence)
  return [safe?same?'Keep the order':'Change the order':'Hold the pickup',
    'Printed order at '+hh(due.time)+' · '+counts(before),
    safe&&!same?'Revised order at '+hh(due.time)+' · '+counts(totals(sequence)):'',
    safe?'From '+hh(s.from)+' · '+label(sequence):'Do not proceed without an agreed fix.'].filter(Boolean)
}
