import {hh,kinds,piece,unit,tag,encode,bengaluru,tenMinutes,carterton,yelahanka,allIDs,arriving} from './model.mjs'
import {inspect,solve,cutoff,ledger} from './solver.mjs'
import {packDesk,pieces} from './handoff.mjs'
import {fieldKey,fieldStories} from './field.mjs'

export function cluster(p){
  // Test one delivery at a time. Prefer the latest arriving type B crate
  // and its companions. A-only plans fall back to their last arrival.
  if(!p.jobs.length)return []
  const group=p.jobs.some(j=>j.type==='b')?'b':'a'
  const t=Math.max(...p.jobs.filter(j=>j.type===group).map(j=>j.at))
  return allIDs(p).filter(i=>p.jobs[i].type===group&&p.jobs[i].at===t)
}
export function validateGroup(p,group){
  if(!Array.isArray(group)||new Set(group).size!==group.length||(!group.length&&p.jobs.length)||
     group.some(i=>!Number.isInteger(i)||!p.jobs[i]||p.jobs[i].type!==p.jobs[group[0]].type||p.jobs[i].at!==p.jobs[group[0]].at))throw Error('Choose a single delivery with a common type and arrival.')
  return group
}
export function lookup(p,group=cluster(p)){
  validateGroup(p,group)
  const r=solve(p),listed=inspect(p),limit=group.length?cutoff(p,group):null
  let fixedLimit=limit
  if(limit&&p.need==='either'&&r.max>=p.qty){
    // Reserve the small cups up front and require exactly the remaining large
    // cups. A feasible listed order also wins the zero-swap tie in solve().
    const {a,b}=r.pick.offer
    fixedLimit=cutoff(b?{...p,a:p.a-a,need:'b',qty:b}:{...p,need:'a'},group)
  }
  return {r,listed,group,limit,fixedLimit}
}
export function displayPlan(p,lookup,mode){
  const {r,listed,group,limit}=lookup
  if(mode==='later'&&(r.earliest===null||r.earliest===p.now))mode='best'
  const plan=mode==='later'?r.alternative:mode==='best'?r.pick:listed
  const when=mode==='later'?r.earliest:p.now
  const full=mode==='later'||plan.max>=p.qty
  const qty=full?p.qty:Math.max(0,plan.max)
  const draw=plan.max<0?{a:0,b:0}:mode==='later'?plan.slot:plan.want
  const rows=ledger(p,plan,when,draw).filter(row=>plan.max>=0||row.why!=='extra')
  const deficit=rows.find(row=>row.leftA<0||row.leftB<0)
  const protect=p.orders.slice().sort((x,y)=>x.time-y.time)
  const ref=deficit?.why==='firm'?deficit:rows.find(row=>row.why==='firm')
  const target=p.orders[ref.id]
  const at=rows.filter(row=>row.time===target.time).at(-1)
  const same=protect.filter(o=>o.time===target.time)
  const opening=deficit?.why==='extra'
  const due=opening?draw:same.reduce((s,o)=>({a:s.a+o.a,b:s.b+o.b}),{a:0,b:0})
  const have={a:(opening?deficit:at).leftA+due.a,b:(opening?deficit:at).leftB+due.b}
  const gap={a:Math.max(0,due.a-have.a),b:Math.max(0,due.b-have.b)}
  const token=qty?packDesk(p,plan.ids,when,qty):null
  const mixDeadline=full&&mode!=='later'&&lookup.fixedLimit?.status==='limited'&&lookup.fixedLimit.time!==limit.time?lookup.fixedLimit.time:null
  return {p,r,listed,group,limit,mixDeadline,mode,plan,when,full,qty,draw,rows,deficit,due,have,gap,opening,deadline:target.time,token}
}
export const isWait=p=>encode(p)===encode(tenMinutes())
export const isShelfCase=p=>p.jobs.length===0&&encode(p)===encode(yelahanka())
export const isExample=p=>isWait(p)||[bengaluru(),carterton()].some(t=>encode(p)===encode(t))
export const nUnits=(p,n)=>n+' '+unit(p,n)
// At decision time, before any work starts, budget extra time for one
// delivery. Running the selected order with any earlier arrival clears
// each crate no later. Fix the issue mix when testing an irreversible loan.
export function delayTrial(v,minutes){
  const {p,group,r}=v
  if(!group.length||!Number.isInteger(minutes)||minutes<=0)throw Error('Choose a delay in whole minutes.')
  const at=p.jobs[group[0]].at+minutes
  const delayed=arriving(p,group,at)
  const robust=solve(delayed)
  const offered=Math.max(0,Math.min(p.qty,r.max))
  const draw=r.pick.offer
  const fixed=offered?solve({...delayed,a:p.a-draw.a,b:p.b-draw.b}).pick:null
  const missing=fixed?{a:Math.max(0,-fixed.a),b:Math.max(0,-fixed.b)}:null
  return {at,robust,offered,draw,missing}
}
export function description(p){
  const field=fieldKey(p)
  if(field)return fieldStories[field]
  if(isShelfCase(p))return 'Set aside 150 water tumblers for a marathon and 600 plates for a celebration. Assume no returns today.'
  if(isWait(p))return 'A school needs a plate and tumbler per guest now. We’ve promised 180 sets for 15:30.'
  if(p.kind==='sets'&&isExample(p))return 'A school needs a plate and tumbler per guest now. We’ve promised 240 sets for 15:30.'
  const name=kinds[p.kind]
  const req=p.need==='pair'?'One steel plate and one tumbler per set.':p.need==='either'?'The drinks stall can take either size.':'The new request needs '+piece(p,p.need,2)+' only.'
  const t=p.orders[0]
  if(p.orders.length>1)return req+' Protect '+p.orders.length+' confirmed pickups.'
  const existing=t.a===t.b&&p.kind==='sets'?t.a+' sets':pieces(p,t.a,t.b)
  if(p.kind==='cups'&&isExample(p))return req+' Smoothies need 30 large cups at '+hh(t.time)+'.'
  return req+' Another '+existing+' '+(t.a+t.b===1||t.a===1&&t.b===1&&p.kind==='sets'?'is':'are')+' promised for '+hh(t.time)+'.'
}
export function atReturnLimit(v){
  if(!v.full||v.when!==v.p.now||!v.group.length)return false
  const limit=v.mixDeadline??(v.limit?.status==='limited'?v.limit.time:null)
  return limit!=null&&v.p.jobs[v.group[0]].at===limit
}
export function callText(v){
  const {p,mode,plan,draw,when,r,full,have,gap,due,deadline,qty,group,limit}=v
  const missing=pieces(p,gap.a,gap.b)
  const field=fieldKey(p)
  if(field==='glasses'&&full){
    const remaining=v.rows.at(-1).leftB
    return {heading:`Yes, all ${qty}.`,key:'Third group · Same morning',
      body:`The three groups take ${p.b-remaining} tumblers between them. That leaves ${remaining} if all ${p.b} were ready.`,
      action:'fourth',cta:'Try a fourth group'}
  }
  if(field==='fourth'||field==='manly')return {heading:`Only ${qty} now`,
    key:field==='fourth'?'What if a fourth group calls?':'What if · Sunday pickup',
    body:field==='fourth'?`Keep ${p.b-qty} for the first three groups. You’re short by ${missing} for a request of ${p.qty}.`:
      `You’re ${missing} short in this scenario. The other 8,115 from this supplier arrived after the festival.`,
    action:'desk',cta:'Offer '+nUnits(p,qty)}
  const clock=hh(deadline)
  const word=n=>nUnits(p,n)
  const total=due.a===due.b&&due.a>0&&p.kind==='sets'
  const early=mode==='list'&&r.max>plan.max
  const possible=mode==='list'&&r.max>=p.qty
  const safeOrder=mode==='list'&&plan.max<0&&r.max>=0
  const showCutoff=v.mixDeadline==null&&limit?.status==='limited'&&group.length&&p.jobs[group[0]].at<=limit.time
  const reason=v.opening?'The request is short by '+missing+' at '+hh(p.now)+'. Reorder to check the largest partial offer.':total?'Only '+Math.max(0,Math.min(have.a,have.b))+' of '+due.a+' promised sets would be ready at '+clock+'.':
     'The '+clock+' pickup would be short by '+missing+'.'
  if(r.max<0)return {heading:'Booking at risk',key:'Stop · No new loan',body:p.jobs.length?'Even without the new request, no order of these crates covers the confirmed pickups. Check stock and arrival times.':'The ready stock cannot cover the confirmed pickups. No incoming stock is listed.',action:'edit',cta:'Review the counts'}
  if(mode==='later')return {heading:'Offer '+hh(when),key:'First full alternative',body:'Keep the original pickups. Offer all '+word(p.qty)+' at '+hh(when)+', once the pieces have cleared.',action:'desk',cta:'Open desk slip'}
  if(full){
    if(atReturnLimit(v)){
      const by=hh(v.mixDeadline??limit.time),labels=group.map(i=>tag(p,i)).join(', ')
      const school=isWait(p)&&group.length===3&&group.every(i=>p.jobs[i].type==='b')
      const body=school?'The tumblers must arrive by '+by+'. Pause at 14:40 to keep all 180 sets for 15:30.':
        labels+' must arrive by '+by+' to release '+pieces(p,draw.a,draw.b)+'. If later, replan before lending.'
      return {heading:qty+' if on time.',key:'Forecast · No time to spare',body,
        action:showCutoff?'stress':'desk',cta:showCutoff?'Test '+hh(limit.time+1)+' arrival':'Open desk slip'}
    }
    let body='Release '+pieces(p,draw.a,draw.b)+'. The confirmed pickups still fit.'
    if(total&&p.orders.length===1&&p.need==='pair')body='Lend '+word(p.qty)+' now and keep all '+due.a+' for '+clock+'.'
    if(v.mixDeadline!=null)body+=' For this mix, '+group.map(i=>tag(p,i)).join(', ')+' must arrive by '+hh(v.mixDeadline)+'. If later, replan before lending.'
    else if(showCutoff)body+=isExample(p)?' The '+piece(p,p.jobs[group[0]].type,2)+' must arrive by '+hh(limit.time)+'.':' Latest return for '+group.map(i=>tag(p,i)).join(', ')+' is '+hh(limit.time)+' if you replan.'
    else body+=' Check every release.'
    return {heading:'Yes, all '+p.qty+'.',key:'Forecast · All pickups fit',body,action:showCutoff?'stress':'desk',cta:showCutoff?'Test '+hh(limit.time+1)+' arrival':'Open desk slip'}
  }
  if(possible||early||safeOrder)return {heading:plan.max<0?'Booking at risk':word(p.qty-qty)+' short',key:plan.max<0?'Check existing pickups':'If you lend '+p.qty+' now',body:plan.max<0?'This queue misses a confirmed pickup before adding the request. Another order covers the booking.':reason+(isWait(p)?' The third plate crate blocks the tumblers.':isExample(p)&&p.kind==='sets'?' The last tumblers clear at 15:45.':''),action:'best',cta:'Reorder the crates'}
  let body=qty?'At most '+word(qty)+' can leave now. ':'Keep the ready stock for the confirmed pickup'+(p.orders.length===1?'':'s')+'. '
  if(r.earliest!==null){
    body+='For all '+word(p.qty)+' at '+hh(r.earliest)+', lend none now'
    body+=r.earliest<(plan.earliest??Infinity)?' and use '+r.alternative.ids.map(i=>tag(p,i)).join(' → ')+' from the start.':'. Wait until the pieces clear.'
  }
  else body+=p.jobs.length?'These crates cannot cover the full request, even later.':isShelfCase(p)?'The other 600 plates are spoken for. Lending all 450 would leave the celebration 50 plates short.':'No incoming stock is listed.'
  return {heading:qty?'Only '+qty+' now':'Hold the loan',key:'Protect the booking',body,action:r.earliest!==null?'later':qty?'desk':'edit',cta:r.earliest!==null?'See '+hh(r.earliest)+' offer':qty?'Offer '+word(qty):'Review stock'}
}
