import {encode,decode,hh,unit,tag,piece,validatePlan,validOrder} from './model.mjs'
import {inspect,split,ledger} from './solver.mjs'

export function packDesk(p,ids,minute,n){
  return [encode(p),validOrder(p,ids).join(''),minute,n].join('.')
}
// Extra data is numeric only. The ledger contains the adjusted plan, so
// opening, resuming or revising it can never charge the minutes twice.
export function checkSlip(calc,practice=false){
  const {plan,ids,offer}=calc.result
  const [a,b,x,y,cost,choice,loss]=calc.payload[1]
  const meta=[a,b,x,y,cost,choice+1,loss,Number(practice)]
  const key=packDesk(plan,ids,plan.now,offer)+'.r'+meta.join('-')
  return unpackDesk(key)
}
function recordNotes(p,meta,time){
  const [a,b,x,y,c,k,d,demo]=meta
  const bad=()=>{throw Error('Check the source records and start time.')}
  if(meta.length!==8||p.kind!=='sets'||p.need!=='pair'||p.now!==time||
    !p.jobs[a]||!p.jobs[b]||a===b||!x||!y||!c||c>90||k>2||demo>1||
    (k?c>time||d>[x,y][k-1]:d!==0))bad()
  const notes=[(demo?'Practice only · ':'')+(k?'Source check '+hh(time-c)+'–'+hh(time)+' · '+c+' min':'No extra check · '+hh(time))]
  for(const [i,id,limit] of [[1,a,x],[2,b,y]]){
    const j=p.jobs[id],floor=j.qty-j.held,original=floor+(i===k?d:limit)
    if(original>j.qty||original<limit)bad()
    const label='C'+(id+1)+' / '+tag(p,id)
    notes.push(label+(i===k?' checked · '+floor+' of '+original:' unverified · plan for '+floor+' of '+original+' (up to '+limit+' fewer)')+' '+piece(p,j.type,original))
  }
  return notes
}
export function unpackDesk(token){
  const original=token
  let meta
  if(typeof token==='string'&&token.includes('.r')){
    const parts=token.split('.r')
    if(parts.length!==2||!/^\d{1,4}(-\d{1,4}){7}$/.test(parts[1]))throw Error('Invalid source record.')
    token=parts[0];meta=parts[1].split('-').map(Number)
    if(meta.join('-')!==parts[1])throw Error('Invalid record values.')
  }
  if(typeof token!=='string'||!/^[a-zA-Z0-9_-]{1,950}\.\d{0,8}\.\d{1,4}\.\d{1,4}$/.test(token))throw Error('This desk slip is incomplete.')
  const [s,queue,t,q]=token.split('.')
  const p=decode(s),ids=queue.split('').map(Number),time=Number(t),n=Number(q)
  if(time<p.now||n<1||n>p.qty||packDesk(p,ids,time,n)!==token)throw Error('Check the request and its collection time.')
  const plan=inspect(p,ids)
  if(time!==p.now&&!plan.steps.some(r=>r.time===time))throw Error('Unexpected collection time.')
  const at=[...plan.balance].reverse().find(r=>r.time<=time)
  const a=Math.min(at.a,...plan.balance.filter(r=>r.time>time).map(r=>r.a))
  const draw=split(p.need,n,a)
  const events=ledger(p,plan,time,draw)
  if(events.some(r=>r.leftA<0||r.leftB<0))throw Error('This queue cannot protect every pickup.')
  const waits=plan.steps.flatMap((step,i)=>{
    const from=plan.steps[i-1]?.time??p.now
    return step.start>from?[{id:step.id,from,until:step.start}]:[]
  })
  return {p,time,n,ids,draw,events,waits,key:original,...(meta?{records:recordNotes(p,meta,time)}:{})}
}
export const pieces=(p,a,b)=>[a&&a+' '+piece(p,'a',a),b&&b+' '+piece(p,'b',b)].filter(Boolean).join(' + ')||'No pieces'
export function taskName(p,r){
  if(r.why==='opening')return 'Ready stock'
  if(r.why==='shelf')return r.a||r.b?'Shelf shortage':'Shelf verified'
  if(r.why==='backup')return 'Spare stock'
  if(r.why==='release')return 'Check '+tag(p,r.id)
  return (r.why==='extra'?'New pickup':'Booking '+(r.id+1))
}
export function paperText(m){
  const {p,n,time,events}=m
  return ['SECOND SITTING | PLAN ONLY',
    'Offer '+n+' '+unit(p,n)+' at '+hh(time),
    'Verify each release. Times are local.',...(m.records||[]),
    ...m.waits.map(w=>hh(w.from)+'-'+hh(w.until)+' WAIT for '+tag(p,w.id)),
    ...events.map(r=>(r.why==='release'?hh(r.start)+'-':'')+hh(r.time)+' '+taskName(p,r)+' '+(r.why==='shelf'?'RECOUNT ':r.why==='release'?'READY ':r.why==='opening'||r.why==='backup'?'IN ':'OUT ')+pieces(p,Math.abs(r.a),Math.abs(r.b))),
    'Stop on delay or mismatch. Check with the desk.'].join('\n')
}
// To issue a pickup, all its pieces must actually have been checked. A check
// can only release the displayed count. A discrepancy stops the checklist.
export function countDesk(m,done){
  if(!Number.isInteger(done)||done<0||done>m.events.length)throw Error('Invalid checklist position.')
  let a=0,b=0
  for(const row of m.events.slice(0,done)){
    a+=row.a;b+=row.b
    if(a<0||b<0)throw Error('Stop and verify the counts.')
  }
  return {a,b,next:m.events[done]||null}
}
