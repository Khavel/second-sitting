import {arriving,hh,tag} from './model.mjs'
import {solve} from './solver.mjs'
import {validateGroup} from './view.mjs'
import {planReserve,reserveReport,bookingExposed} from './reserve.mjs'
import {button} from './paint.mjs'

// A revised ETA is known before dispatch. Discover the short crate only
// when it clears. A smaller offer must have its own executable checklist.
export function combinedRisk(p,group,minutes){
  validateGroup(p,group)
  if(p.need!=='pair'||!group.length||!Number.isInteger(minutes)||minutes<=0)throw Error('Choose a set loan and a positive delay.')
  const original=p.jobs[group[0]].at,at=original+minutes
  const late=arriving(p,group,at)
  const cap=plan=>Math.max(0,Math.min(p.qty,solve(plan).max))
  const now=cap(p),maximum=solve(late).max,delay=Math.max(0,Math.min(p.qty,maximum))
  const missing=now?planReserve(p,now).flexQty:0
  const audit=delay?reserveReport(late,delay):null
  const both=audit?.flexQty??0
  const failed=audit?.rows.filter(r=>!r.ok).map(r=>tag(p,r.id))??[]
  const atRisk=maximum<0||(!both&&bookingExposed(late))
  return {p,group,minutes,original,at,delay,missing,both,failed,audit,atRisk}
}

export function combinedView(r,example){
  const {p,group,minutes,original,at,delay,missing,both,failed,audit}=r
  const names=group.map(i=>tag(p,i)).join(', ')
  const count=n=>n+(n===1?' set':' sets')
  const row=(title,n)=>'<div class="experiment"><b>'+title+'</b><strong>'+count(n)+'</strong></div>'
  const times=[1,5,10,15,30].filter(d=>original+d<1440)
  const cause=r.atRisk?'Even if you lend nothing, the booking is at risk. Count spare pieces or agree a later pickup.':
    !delay?'The delayed return alone rules out lending now. Keep the ready stock for the bookings.':
    failed.length?'With '+count(delay)+' out, a short count in '+failed.join(' or ')+' defeats this queue. No other starting order covers every shortage.':
    'The revised order can cover any one missing piece. Check counts as you go.'
  const showMath=example&&minutes===5
  const detail=showMath?'Only two 20-minute tumbler checks fit by 15:45. If one crate has 59, lending 60 leaves 60 + 60 + 59 = 179 tumblers for 180 people. Keep one set back.':cause
  return `<div class="reserve-info">
    <p class="notice-id">${example?'Simulation · Line 5512 · 180 due at 15:45':'Your plan · Before lending'}</p>
    <p>Request for <b>${count(p.qty)}</b>. The driver calls before you start. ${names} will arrive after ${hh(original)}. How late?</p>
    <div class="lag" role="group" aria-label="Driver delay">${times.map(d=>button('riskMinutes-'+d,'+'+d+' min','outline','aria-pressed="'+(minutes===d)+'"')).join('')}</div>
    <div class="scores${!both?' hold':''}">${row('One missing, on time',missing)}${row(hh(at)+' return, full counts',delay)}${row(hh(at)+' and one missing',both)}</div>
    <div class="budget" role="status"><div class="eyebrow">Both risks · ${hh(at)} return</div>
    <h3>${both?'Offer '+count(both):'Hold the loan'}</h3><p>${detail}</p></div>
    ${both?'<p>Start in this order<br><b class="reserve-run">'+audit.best.ids.map(i=>tag(p,i)).join(' → ')+'</b></p>':''}
    <p class="small">One piece could be missing in any crate. You learn which one at the end of its check. On a shortage, report it on the desk slip before marking the crate ready. Only unfinished checks can move.</p>
    <div class="actions">${both?button('reserveSlip','Make '+both+'-set slip','solid'):''}${example?button('backFifth','Try the on-time shift','outline'):button('bufferReturn','Change the delay','outline')}${button('close','Back to planner','textbutton')}</div></div>`
}
