import {tag,hh,piece} from './model.mjs'
import {button} from './paint.mjs'
import {dishes,icon} from './art.mjs'

export function fifthView(c){
  const {p,stock,due,choice,loss,options,selected,time,work,report}=c
  const gap=work[2].start-work[1].time
  const toggle=(type,label)=>button('loss-'+type,label,'tab','aria-pressed="'+(type===loss)+'"')
  const history=work.map((r,i)=>{
    const type=p.jobs[r.id].type
    return (i===2?`<span class="reserve-gap">Wait<br>${gap} min</span>`:'')+`<div class="reserve-check ${r.missing?'less':''}">
      <time>${hh(r.time)}</time><strong>${tag(p,r.id)} · ${r.count}</strong><span>${piece(p,type,r.count)}</span></div>`
  }).join('')
  const choices=options.map(o=>button('fifth-'+o.type,
    dishes(o.type,'sets')+'<span><b>Check '+o.label+'</b><small>'+o.qty+' '+piece(p,o.type,o.qty)+'</small></span>',
    'reserve-pick '+(o.type==='a'?'plates':'tumblers'),'aria-pressed="'+(choice===o.type)+'"')).join('')
  const result=!selected?'Choose a crate to see what’s ready at '+hh(due.time)+'.':`<strong>${selected.ok?'All '+due.a+' sets ready.':'One set short.'}</strong> ${selected.a} plates and ${selected.b} tumblers at ${hh(due.time)}.`
  return `<div class="fifth">
    <p class="notice-id">Simulation · Grid line ${c.line} · ${hh(time)}</p>
    <p>The school took ${p.qty} of ${p.a} sets. Another group needs <b>${due.a} sets at ${hh(due.time)}</b>. One more crate can clear in time.</p>
    <div class="seg" role="group" aria-label="Which piece is missing?">${toggle('a','Missing plate')}${toggle('b','Missing tumbler')}</div>
    <div class="reserve-time" aria-label="Completed checks">${history}</div>
    <div class="reserve-now"><span>On the shelf</span><strong>${stock.a} plates + ${stock.b} tumblers</strong></div>
    <h3>Which crate goes next?</h3>
    <div class="reserve-choices">${choices}</div>
    <div class="reserve-result ${selected?(selected.ok?'fits':'miss'):''}" role="status">${result}</div>
    <p class="small">${selected?'Switch the missing piece above. Keep your choice and see if it still works.':'Each check takes '+p.jobs[0].mins+' minutes. A crate counts as soon as the check ends.'}</p>
    <details><summary>Why wait ${gap} minutes?</summary>
    <p>At ${hh(work[1].time)} a third plate crate is ready. Start it and you can check only two tumbler crates before pickup. If either is short, the booking fails.</p>
    <p>Wait for the tumblers at ${hh(work[2].start)}. Check two crates of each kind first. Now the last check can go to whichever item is short. A fixed order protects ${report.fixedQty} sets for the school. Keeping that choice open protects ${report.flexQty}.</p></details>
    <div class="actions">${button('both','Driver five minutes late too','outline')}${button('auditFifth','Test all '+report.rows.length+' shortages '+icon('arrow'),'solid')}${button('close','Back to the planner','textbutton')}</div>
  </div>`
}

export function reserveView(r,fromGame=false){
  const {p,n,fixedQty,flexQty,rows,best}=r
  const label=i=>tag(p,i)
  const amount=q=>q===1?'1 set':q+' sets'
  const replacement=rows.some(x=>x.switchAt)
  const message=flexQty>fixedQty?'Decide the next check after counting. No fixed sequence protects this whole offer.':
    flexQty<n?'Even a change of order cannot protect all '+n+'. Keep one set back.':
    'One fixed order already covers every single short count.'
  const run=best.ids.map(label).join(' → ')
  const losses=rows.map(row=>{
    const change=row.switchAt
    const action=!row.ok?'Needs help':row.stays?'Keep order':hh(change.at)+' · '+label(change.id)+' before '+label(change.instead)
    return `<li><b>${label(row.id)} · ${row.actual}</b><time>${hh(row.at)}</time><strong class="${row.ok?(row.stays?'stay':'swap'):'miss'}">${action}</strong></li>`
  }).join('')
  const note=flexQty<n?'The table tests the larger amount. '+(flexQty?'The smaller slip keeps one set back.':'Hold the request.'):
    replacement?'Follow the starting order. On a short count, choose <b>Delay or count mismatch</b> before marking that crate ready. Enter the actual count and check the revised order.':
    'Verify every count on the desk slip. Report a mismatch before marking the crate ready.'
  const wait=r.slip.waits.map(w=>'Wait '+hh(w.from)+'–'+hh(w.until)+' for '+label(w.id)+'.').join(' ')
  return `<div class="reserve-info">
    <p class="notice-id">${fromGame?'Simulation · Line 5512':'Your plan'} · ${r.tried.toLocaleString('en-US')} ${r.tried===1?'order':'orders'} checked</p>
    <p>${fromGame?`Tumblers return at <b>${hh(p.jobs.find(j=>j.type==='b').at)}</b>. Booking at <b>${hh(p.orders[0].time)}</b>. `:''}Loan of <b>${amount(n)} at ${hh(p.now)}</b>. Assume one usable piece is missing in any one crate. You only find out when that check ends.</p>
    <div class="scores"><div class="experiment"><b>Best fixed order</b><strong>${amount(fixedQty)}</strong></div><div class="experiment"><b>Change order after counting</b><strong>${amount(flexQty)}</strong></div></div>
    <p><b>${message}</b></p>
    <p>Start in this order<br><b class="reserve-run">${run}</b>${wait?'<br>'+wait:''}</p>
    <div class="reserve-legend">${amount(n)} out · Test each row separately</div>
    <ol class="reserve-list">${losses}</ol>
    <p class="small">Each row shows the usable count, finish time and response. ${note} All times must hold. No extra stock or later pickups.${fromGame?' The slip starts this practice shift at 14:00.':''}</p>
    <div class="actions">${fromGame?button('both','Driver five minutes late too','outline'):''}${flexQty?button('reserveSlip','Make '+flexQty+'-set slip '+icon('arrow'),'solid'):''}${button(fromGame?'backFifth':'margin',fromGame?'Try the last check':'Back to the margin','textbutton')}</div>
  </div>`
}
