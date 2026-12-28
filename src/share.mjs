import qrcode from 'qrcode-generator'
import {hh,kinds,piece,unit,tag,encode,validatePlan,ecoReport} from './model.mjs'
import {cluster,validateGroup} from './view.mjs'
import {paperText,unpackDesk,taskName} from './handoff.mjs'
import {button,tableHTML} from './paint.mjs'
import {icon} from './art.mjs'
import {fieldSources} from './field.mjs'

export function qrFor(payload){
  const code=qrcode(0,'M')
  qrcode.stringToBytes=s=>Array.from(new TextEncoder().encode(s))
  code.addData(payload,'Byte')
  code.make()
  return code
}
export function saveView({p,mode,group}){
  return {viewVersion:1,p,mode,group}
}
export function readView(x){
  if(x?.viewVersion===undefined){
    const p=validatePlan(x)
    return {p,mode:'list',group:cluster(p)}
  }
  if(x.viewVersion!==1||Object.keys(x).sort().join(' ')!=='group mode p viewVersion'||!['list','best','later'].includes(x.mode))throw Error('Invalid saved view.')
  const p=validatePlan(x.p)
  return {p,mode:x.mode,group:validateGroup(p,x.group)}
}
function ledgerCsv(p,rows,status){
  const k=kinds[p.kind]
  return [['Time - '+status,'Transaction',k.a+' change',k.b+' change',k.a+' remaining',k.b+' remaining'],
    ...rows.map(r=>[hh(r.time),taskName(p,r),r.a,r.b,r.leftA,r.leftB])].map(row=>row.join(',')).join('\r\n')+'\r\n'
}
export function csvFor(v){
  return ledgerCsv(v.p,v.rows,v.full?'Feasible forecast':v.plan.max<0?'Rejected scenario - confirmed pickups only':'Rejected scenario - full request')
}
export function offerCsv(v){
  const {p,events,n}=unpackDesk(v.token)
  return ledgerCsv(p,events,n<p.qty?'Feasible partial offer forecast':'Feasible full offer forecast')
}
export function privatePage(){
  return typeof location==='undefined'||location.protocol==='file:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname)
}
export function planFragment(v){
  return '#plan='+encode(v.p)+'.'+v.mode+'.'+v.group.join('')
}
export function plannerLink(v){
  return location.href.split('#')[0]+planFragment(v)
}
export function deskLink(v){
  if(location.protocol==='file:')return null
  return new URL('/desk#'+v.token,location.origin).href
}
export function shareView(v){
  const note=privatePage()?'On this device only. To move the plan, export it and open the file in another copy of Second Sitting.':
  'Anyone with the link can see these counts and times. The numbers travel in the link. No automatic updates.'
  return `<h3>Reopen this exact view</h3><p>${note}</p>
   <div class="copyline"><input id="publicLink" readonly aria-label="Plan link">${button('copy',icon('copy')+' Copy','solid')}</div>
   <h3>Carry a plan</h3><p>This plan starts a fresh checklist. To pass on completed checks, choose Save shift file on the desk.</p>
   <div class="actions">${button('export',icon('download')+' Export plan','outline')}${button('import','Open JSON','outline')}
   ${!v.full?button('csv','Rejected scenario CSV','outline'):''}
   ${v.token?button('offerCsv',v.full?'Full offer CSV':'Partial offer CSV','outline'):''}</div>
   <input type="file" id="file" accept=".json,application/json" hidden>
   <div class="problem" role="alert" hidden></div>
   ${v.token?'<hr>'+button('desk',icon('receipt')+' Make a desk slip','solid'):'<p class="small">Choose a feasible offer to make a desk slip.</p>'}`
}
export function deskContent(v){
  const data=unpackDesk(v.token)
  const {p,n,time}=data
  const body=paperText(data)
  const local=privatePage()
  const code=qrFor(local?body:deskLink(v))
  const note=local?'The code contains plain text. Scan it to take the list with you.':'Scan to open the checklist on another device. It contains counts and times only.'
  return `<h3>${n} ${unit(p,n)} at ${hh(time)}${n!==p.qty?' · Partial offer':''}</h3>
   <p>${n!==p.qty?'Offering '+n+' of '+p.qty+' requested. ':''}One alternative only. No booking has been made. Verify counts and times with the team.</p>
   ${data.records?'<div class="ocOrder">'+data.records.join('<br>')+'</div>':''}
   <div class="handoff"><div class="qr">${code.createSvgTag({cellSize:4,margin:16,scalable:true})}</div>
   <div><p>${note}</p><div class="actions">${button('openDesk','Open checklist '+icon('arrow'),'solid')}${button('saveDesk',icon('download')+' Save offline','outline')}</div></div></div>
   <details><summary>Read the packing list</summary><pre>${body}</pre></details>`
}
export function methodView(){
  return `<h3>Can you say yes to a new loan?</h3>
  <p>At a tableware bank, a volunteer lends reusable dishes and takes them back after events. Count the pieces already cleared. Set aside every promised pickup and try different orders for processing the returns.</p>
  <h3>How the calculation works</h3>
  <p>One station, up to eight crates, one to three confirmed pickups. A crate can start when it arrives and the station is free. Its usable pieces appear together at the end of the entered duration. Held pieces stay out. A release at the pickup minute counts. Only use this convention if the time includes moving the pieces to the counter.</p>
  <p>For each distinct order, the planner subtracts all confirmed pickups at their times. The smallest remaining count of each piece, now or later, is the most that can safely be allocated in the model. A full set needs one of each. A flexible cup request can use any mix of the two remaining sizes.</p>
  <p>The best order tries to fill the whole request now with the fewest adjacent changes. Otherwise it maximises the amount available now and separately looks for the earliest full offer. The return test moves one delivery together, searching all orders again at each candidate time.</p>
  <p>For paired sets, <b>Check the margin</b> uses the displayed queue and on-time releases. A single missing piece can reduce a balance by one after that crate clears. Test one loss at a time. Use the actual finish and cleared count on the desk if something changes.</p>
  <h3>Assumptions to check</h3>
  <p>No new returns from outgoing loans. A single station handles crates one at a time without interruption. There is no automatic check of washing, staff, delivery, breakage or actual availability. A person must verify hygiene, each count and the release time. If in doubt, hold the pieces. Times are local to the same day. +1 indicates tomorrow.</p>
  <h3>Where the examples came from</h3>
  <p><a href="${kinds.sets.href}" target="_blank" rel="noopener noreferrer">Let’s Be The Change, Bengaluru</a> describes a real steel cutlery bank, inspections, late returns and missing items. <a href="${kinds.cups.href}" target="_blank" rel="noopener noreferrer">Enviroschools in Carterton</a> reports shortages and cups too small for smoothies. The school scenarios use invented times and counts. The separate <a href="${ecoReport}" target="_blank" rel="noopener noreferrer">Yelahanka report</a> supplies stock and loan sizes for a hypothetical overlap. No operator supplied or tested a plan.</p>
  <p>The <a href="${fieldSources.glasses}" target="_blank" rel="noopener noreferrer">Gurugram interview</a> describes three groups borrowing 30 steel glasses each. The <a href="${fieldSources.manly}" target="_blank" rel="noopener noreferrer">Manly report</a> separates a Sunday delivery from a later batch. Only the published quantities and sequence come from those sources. The new requests, pickup windows and opening balances are assumptions.</p>
  <h3>After a handover</h3>
  <p>The desk keeps completed pickups fixed. It checks which spare combinations can cover every remaining shortage. A larger quantity of the other item can free up a check. A preview is provisional. Count the spares or agree a later pickup before changing the order.</p>
  <p>No accounts, payments, reservations or analytics. This tab holds your working copy. A link contains a snapshot. The desk also records checked steps and holds in the current page’s browser history when available. Export before closing.</p>
  <div class="actions">${button('replay','Replay a simulated interruption','outline')}${button('samples','See the examples','textbutton')}</div>`
}
