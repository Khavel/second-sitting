import {hh,kinds,piece,unit,tag,encode,bengaluru,carterton,allIDs,ecoReport} from './model.mjs'
import {pieceMargin} from './margin.mjs'
import {fieldKey,fieldSources} from './field.mjs'
import {icon,dishes} from './art.mjs'
import {pieces,taskName} from './handoff.mjs'
import {callText,nUnits,description,isExample,isWait,isShelfCase,delayTrial,atReturnLimit} from './view.mjs'

export const button=(act,txt,cls='link',opts='')=>'<button type="button" class="'+cls+'" data-do="'+act+'" '+opts+'>'+txt+'</button>'
export function noticeView(c,counts){
  const {p,first,category,line,atStart,atCheck,early,late,startView,afterView}=c
  const due=p.orders[0],crate=tag(p,first.id)
  const outcome={
    earlyOnly:`An early count saves this pickup. Once ${crate} clears, there isn’t time to check everything needed by ${hh(due.time)}.`,
    either:'Changing the order works even after the short count. There is still time to check enough pieces.',
    unchanged:'Both groups fit even with the original order. There is no reason to switch crates.',
    neither:'Knowing earlier cannot create more pieces. Even the best order needs help to keep both commitments.'
  }[category]
  function panel(t,title,view,ok,firstRun){
    const stock=view.stock
    const short=pieces(p,Math.max(0,due.a-stock.a),Math.max(0,due.b-stock.b))
    const note=ok?'Enough for the booking.':short+' short.'
    const buttonText=firstRun?'See the forecast':'Take over the desk'
    const locked=firstRun?[]:late.prefix.filter(r=>r.why==='release').map(r=>r.id)
    return `<section class="notice-panel ${ok?'fits':''}">
      <div class="eyebrow">${hh(t)} · ${title}</div>
      <h3>${ok?'Keep '+hh(due.time):'Needs help'}</h3>
      <ol>${view.cleared.map(r=>`<li class="${r.id===first.id?'one-short':''}"><time>${hh(r.time)}</time><b>${tag(p,r.id)}</b><span>${pieces(p,r.a,r.b)}</span>${locked.includes(r.id)?'<span aria-label="Already checked">✓</span>':''}</li>`).join('')}</ol>
      <div class="notice-stock"><small>At ${hh(due.time)} · No extras</small>
      <b>${pieces(p,stock.a,stock.b)}</b><strong>${note}</strong></div>
      ${button((firstRun?'noticePlan':'noticeDesk')+'-'+line,buttonText+icon('arrow'),firstRun?'outline':'solid')}
    </section>`
  }
  return `<p class="notice-id">Simulation · Grid line ${line}</p>
    <p>${p.a} sets ready. Lend ${p.qty} at ${hh(p.now)} and keep ${due.a} for ${hh(due.time)}. Tumblers arrive at ${hh(p.jobs[first.id].at)}. ${crate} has <b>59 instead of 60</b>. Each check takes ${p.jobs[0].mins} minutes.</p>
    <div class="notice-grid">${panel(p.now,'Before work',startView,atStart,true)}${panel(first.time,'At the desk',afterView,atCheck,false)}</div>
    <p><b>${outcome}</b></p>
    <p class="small">Both columns assume the full loan leaves. Times show when checks finish. The early plan assumes an accurate count from the driver. Every crate still needs inspection. ✓ means already checked. The desk opens in a new tab.</p>
    <p>Knowing earlier made the difference in <b>${counts.earlyOnly} of ${counts.issued.toLocaleString('en-US')} simulations</b>. These are invented days, with equal weight.</p>
    <div class="actions">${button('tryTiming-'+line,'Try another case','outline')}${button('last','Try the last check','textbutton')}${button('close','Back to the planner','textbutton')}</div>`
}
export const titleCase=t=>t[0].toUpperCase()+t.slice(1)
const numberText=x=>x>0?'+'+x:x<0?'−'+(-x):'0'
export function intro(p){
  const field=fieldKey(p)
  const origin=field==='manly'?'Manly · What if?':field?'Gurugram · 2018 figures':isShelfCase(p)?'Yelahanka · What if?':isExample(p)?(p.kind==='sets'?'Bengaluru · Plate bank':'Carterton · Festival'):'Custom plan'
  return `<div class="over">${icon('pin')} ${origin} <i></i> ${hh(p.now)}${isExample(p)||isShelfCase(p)||field?' demo':''}</div>
  <h1 id="question">Can we lend <em>${p.qty} more ${unit(p,p.qty)}?</em></h1>
  <p>${description(p)}</p>`
}
function lineFor(v){
  const {p,mode,limit,group,r,listed,plan}=v
  const uniform=p.jobs.every(j=>j.mins===p.jobs[0]?.mins)
  if(!p.jobs.length)return 'No crates are due. Only counted shelf stock can be lent.'
  if(isWait(p))return mode==='list'?'One station · 20 min per crate · Tumblers arrive at 14:50. Times show completion.':'Wait 10 min for the tumblers. Check T1 and T2 before P3.'
  if(mode==='list')return 'One station checks '+(uniform?'one crate every '+p.jobs[0].mins+' min':'one crate at a time')+'. Times show when pieces are ready.'
  const t=group[0]!==undefined?p.jobs[group[0]]:null
  if(limit?.status==='limited'&&t?.at>limit.time)return group.map(i=>tag(p,i)).join(', ')+' · '+(t.at-limit.time)+' min past the '+hh(limit.time)+' cutoff.'
  if(mode==='best'&&isExample(p))return p.kind==='sets'?'Move P4 to the end. T3 now clears at 15:30, just in time.':'Check the large cups before S2. L1 now clears at 12:24.'
  if(mode==='best'&&r.max>listed.max&&listed.max>=0&&listed.max<p.qty)return 'Same stock. A different order frees '+nUnits(p,Math.min(p.qty,r.max)-Math.min(p.qty,listed.max))+' now.'
  if(mode==='later')return 'The new pickup moves to '+hh(v.when)+'. The original bookings stay put.'
  return r.tried+' distinct '+(r.tried===1?'order':'orders')+' checked. Only completed crates add stock.'
}
function crateView(v){
  const {p,deadline,plan}=v
  if(!plan.steps.length){
    const fmt=n=>n.toLocaleString('en-US')
    return `<div class="shelf-numbers"><table><caption class="sr">All confirmed pickups reserved first</caption>
      <thead><tr><th scope="col">Item</th><th scope="col">Ready</th><th scope="col">Booked</th><th scope="col">Free</th></tr></thead>
      <tbody>${['a','b'].filter(x=>p[x]||p.orders.some(o=>o[x])||p.need===x||p.need==='pair'||p.need==='either').map(x=>{
        const held=p.orders.reduce((n,r)=>n+r[x],0),free=p[x]-held
        return '<tr><th scope="row">'+titleCase(kinds[p.kind][x])+'</th><td>'+fmt(p[x])+'</td><td>'+fmt(held)+'</td><td class="'+(free<0?'neg':'spare')+'">'+fmt(free)+'</td></tr>'
      }).join('')}</tbody></table></div>`
  }
  const breakAt=plan.steps.findIndex(s=>s.time>deadline)
  const pauses=plan.steps.map((s,i)=>s.start-(plan.steps[i-1]?.time??p.now))
  const first=plan.steps.length<8?pauses.findIndex(t=>t>0):-1
  return `<div class="crates" style="--n:${plan.steps.length+(first>=0?1:0)}">${plan.steps.map((s,i)=>{
    const j=p.jobs[s.id],k=tag(p,s.id),late=s.time>deadline,m=j.qty-j.held,desc=piece(p,j.type,m)
    const aria=`Edit ${k}, ${m} ${desc} ready at ${hh(s.time)}${late?', after the pickup':''}`
    const gap=i===first?`<div class="crate idle"><span class="box"><span class="label">WAIT</span><span class="dishes">${icon('clock')}</span><strong>${pauses[i]}</strong> <span class="thing">min</span></span><time>${hh(s.start)}</time></div>`:''
    return gap+`<button type="button" class="crate t-${j.type}${late?' late':''}${i===breakAt?' cut':''}" data-do="job-${s.id}" aria-label="${aria}">
      <span class="box"><span class="label">${k}${j.held?' −'+j.held:''}</span>${dishes(j.type,p.kind)}<strong>${m}</strong> <span class="thing">${desc}</span></span>
      <time>${hh(s.time)}</time></button>`
  }).join('')}</div>`
}
function availability(v){
  const {p,due,have,deadline}=v
  const fields=['a','b'].filter(x=>due[x])
  const balanceNote=v.plan.max<0?'Without the new loan':v.opening?'Required for the new request':v.mode==='later'?'With the '+hh(v.when)+' offer':'After lending '+p.qty+' now'
  return `<div class="cover"><div class="cover-head"><span>${icon('lock')} ${v.opening?'Ready now':hh(deadline)+' pickup'}</span><span>${balanceNote}</span></div>
  <div class="bars">${fields.map(x=>{
    const need=due[x],supply=have[x],negative=supply<0,missing=need-supply
    return `<div class="bar ${missing>0?'bad':''}"><div><b>${titleCase(kinds[p.kind][x])}</b> <span>${negative?'−'+Math.abs(supply):supply} / ${need}</span></div>
      <div class="rail" aria-hidden="true"><i style="width:${Math.max(0,Math.min(100,supply*100/need))}%"></i></div></div>`
  }).join('')}</div></div>`
}
function tickets(v){
  const c=callText(v)
  const {p,r,mode,token,full}=v
  const showBack=mode==='best'&&v.limit?.status==='limited'&&v.group.length&&p.jobs[v.group[0]].at>v.limit.time
  const alt=showBack?button('restore','Try '+hh(v.limit.time)+' instead','panel-action'):token&&c.action!=='desk'?button('desk',icon('receipt')+' Desk slip','panel-action'):button('audit',icon('list')+' Check the numbers','panel-action')
  const state=full?'ok':r.max<0?'warn':'gap'
  const buffer=mode==='best'&&atReturnLimit(v)
  const secondary=buffer?'<div class="both">'+button('buffer',icon('clock')+(p.jobs[v.group[0]].at<=1434?' Allow 5 min':' Allow 1 min'),'panel-action')+alt+'</div>':alt
  return `<aside class="ticket ${state}" aria-label="Recommendation">
    <div><div class="stamp">${icon(full?'check':'dot')} ${c.key}</div><h2 id="decision" tabindex="-1">${c.heading}</h2><p>${c.body}</p></div>
    <div class="choices${buffer?' tested':''}">${button(c.action,c.cta+icon(c.action==='best'?'swap':'arrow'),'primary')}${secondary}</div>
    ${p.jobs.length?button('fresh','Use my counts','own-counts'):''}
  </aside>`
}
export function board(v,undo=false){
  const {p,r,mode,plan,when}=v
  const view=(mid,title)=>button(mid,title,'tab','aria-pressed="'+(mid===mode)+'"')
  return `<div class="workbench">${tickets(v)}<section class="counter" aria-label="Crate queue">
    <div class="row"><h2>${p.jobs.length?'Return desk':'Shelf check'}</h2>${p.jobs.length?'<div class="seg" role="group" aria-label="Compare queues">'+view('list',isWait(p)?'Keep busy':'As listed')+view('best','Best order')+(mode==='later'?view('later','Later'):'')+'</div>':button('fresh','Use my counts','outline')}</div>
    <div class="shelf"><span>Ready at ${hh(p.now)}</span> <b>${pieces(p,p.a,p.b)}</b></div>
    <p class="subline">${lineFor(v)}</p>
    ${crateView(v)}
    ${availability(v)}
  </section></div>
  <div class="under"><span>${icon('clock')} ${p.jobs.length?'Select a crate to move it or hold pieces.':'No pending crates.'} <span class="extra">Forecast only. Check actual releases.</span></span>
   <div>${button('audit',icon('list')+' Stock ledger')}${undo?button('undoEdit',icon('reset')+' Undo edit'):button('reset',icon('reset')+(isExample(p)?' Reset':' Examples'))}</div>
  </div>`
}
export function delayPanel(v,minutes){
  const {p,group}=v
  const t=p.jobs[group[0]].at
  const {at,robust,offered,draw,missing}=delayTrial(v,minutes)
  const amount=Math.max(0,Math.min(robust.max,p.qty))
  const choices=[1,5,10,15,30].filter(d=>t+d<1440)
  const shift=group.map(i=>tag(p,i)).join(', ')
  const offer=robust.max<0?'Booking at risk':amount?nUnits(p,amount)+' can go now':'Hold the loan'
  const later=robust.max<0?'Even without lending anything new, no queue meets every booking.':amount===p.qty?'The full request still fits. Use the revised queue and check every release.':robust.earliest===null?'A full loan will not fit with these returns.':'Alternatively, offer all '+nUnits(p,p.qty)+' at '+hh(robust.earliest)+'.'
  const cost=!offered?'':missing.a+missing.b?
     'Reordering alone won’t cover the '+(p.orders.length===1?'booking':'bookings')+'. The smallest backup this plan needs is <strong>'+pieces(p,missing.a,missing.b)+'</strong>.':
     'The bookings can still be covered with this exact mix. The queue may need to change.'
  return `<p>Before any crate starts, allow extra time for ${shift}. Expected return <b>${hh(t)}</b>. How late could the driver be?</p>
   <div class="lag" role="group" aria-label="Extra minutes">${choices.map(d=>button('lag-'+d,'+'+d+' min','outline','aria-pressed="'+(minutes===d)+'"')).join('')}</div>
   <div class="budget" role="status"><div class="eyebrow">${hh(at)} return · Best order</div>
   <h3>${offer}</h3><p>${later}</p>
   ${offered?'<hr><b>If you send '+pieces(p,draw.a,draw.b)+' now</b><p>'+cost+'</p>':''}</div>
   <p class="small">Only this delivery changes. A queue that works at ${hh(at)} also works for an earlier return. Choose one offer before handing anything over.</p>
   <div class="actions">${p.need==='pair'?button('joint-'+minutes,'What if one piece is missing too?','outline'):''}${button('allow-'+minutes,'Use '+hh(at)+' return '+icon('arrow'),'solid')}${button('close','Keep '+hh(t),'textbutton')}</div>`
}
export function marginView(v){
  const {p,plan}=v
  const {normal,protectedQty:q,tried,threats}=pieceMargin(p,plan.ids)
  const tags=threats.map(i=>tag(p,i)).join(', ')
  const metric=(label,n)=>'<div class="experiment"><b>'+label+'</b><strong>'+(n<0?'At risk':n)+'</strong></div>'
  const help=isWait(p)?metric('Tumblers 5 min late, full counts',Math.min(p.qty,delayTrial(v,5).robust.max)):''
  return `<p>How many sets can leave at <b>${hh(p.now)}</b>? Keep the current queue. Test each change separately.</p>
   <div class="scores">${metric('On time, full counts',normal)}${help}${metric('On time, one piece missing',q)}</div>
   <p>${threats.length?'The '+normal+'-set offer fails if one piece is missing from any of these crates. <b>'+tags+'</b>.':'The offer holds whichever crate comes back one piece short.'}</p>
   <p>${q>0?'Lend <b>'+nUnits(p,q)+'</b> now and the bookings still fit even if one usable piece is missing from '+(tried===1?'the only usable crate':'any one of the '+tried+' crates')+'. Use the same order.':'Hold the loan. There is no room for one missing piece if you lend now.'}</p>
   <p class="small">This allowance covers one missing piece across all returns. It assumes every crate clears on time. If the count changes, pause the checklist and enter the actual number.</p>
   <div class="actions">${q>0?button('marginDesk','Make '+q+'-set slip '+icon('arrow'),'solid'):''}${button('close','Back to the plan','textbutton')}</div>
   ${normal>0&&tried?'<hr><p><b>Would another order help?</b> Test the '+normal+'-set offer again. Allow the remaining checks to change only after a shortage is found.</p><div class="actions">'+button('protectOrder','Test other orders','outline')+button('last','Try the last check','textbutton')+'</div>':''}`
}
export function insight(v){
  const {p,group,limit,r}=v
  const field=fieldKey(p)
  if(field==='glasses'||field==='fourth')return `<section class="risk source-note"><div><div class="eyebrow">Crockery Bank for Everyone · India</div>
    <h3>One hundred steel <em>glasses.</em></h3>
    <p>In a <a href="${fieldSources.glasses}" target="_blank" rel="noopener noreferrer">founder interview</a>, Sameera Satija describes buying 100 steel glasses in 2018. Three groups received 30 each for water distribution. The glasses were washed and reused at the event.</p>
    <p>We count a glass as a tumbler and assume all 100 start ready, with no returns between pickups. The 09:00 window and fourth request are invented. The interview does not say ten clean glasses were available.</p></div>
    <div>${button(field==='glasses'?'manly':'glasses',field==='glasses'?'Try a festival in Australia':'Back to the third group','outline')}</div></section>`
  if(field==='manly')return `<section class="risk source-note"><div><div class="eyebrow">Manly Food and Wine Festival · Australia</div>
    <h3>Washed <em>by when?</em></h3>
    <p>In the <a href="${fieldSources.manly}" target="_blank" rel="noopener noreferrer">2005 festival report</a>, Pages Hire returned 2,386 washed plates on Sunday morning and 8,115 after the festival. Only the first batch can count towards a Sunday lunch.</p>
    <p>We isolate this supplier, assume that first batch is still ready, and invent both noon pickups. We leave out the opening inventory and three hotels washing plates. The report does not describe a shortage of 14 plates.</p></div>
    <div>${button('glasses','Try a lending bank in India','outline')}</div></section>`
  const t=group.length?p.jobs[group[0]]:null
  let panel=''
  if(t){
    const type=piece(p,t.type,group.reduce((sum,id)=>sum+p.jobs[id].qty,0))
    let lead='This return can wait.'
    if(limit.status==='limited')lead='Back by <em>'+hh(limit.time)+'</em>'
    if(limit.status==='impossible')lead='Changing this time alone won’t do it.'
    let detail=limit.status==='limited'?'Latest return for lending all '+p.qty+' now. A minute later rules out every crate order.':limit.status==='independent'?'The full request still fits if these crates arrive after every booking.':'Even at '+hh(p.now)+', these crates cannot make the full request fit. Test another count or pickup time.'
    if(v.mixDeadline!=null){
      lead='This mix needs a return by <em>'+hh(v.mixDeadline)+'</em>'
      detail='After that, change the cup mix before lending and recheck the queue. '+(limit.status==='limited'?'With a different mix the latest possible return is '+hh(limit.time)+'.':'A different mix works even if the return comes after every booking.')
    }else if(!isWait(p)&&limit.status!=='impossible'){
      detail+=' Replan '+(p.need==='either'?'the queue and cup mix':'the queue')+' before lending.'
    }
    panel=`<section class="risk"><div><div class="eyebrow">${icon('clock')} ${group.map(i=>tag(p,i)).join(' · ')} &nbsp;·&nbsp; ${type}</div>
    <h3>${lead}</h3>
    <p>${detail}</p>
    ${t.at<1439?button('buffer','Allow for a delay '+icon('arrow'),'link allow'):''}
    </div><div class="dial"><div class="eyebrow">Expected return</div>
    <div class="adjust">${button('sooner',icon('minus'),'round','aria-label="One minute earlier"'+(t.at===p.now?' disabled':''))}
    <b>${hh(t.at)}</b>${button('later1',icon('plus'),'round','aria-label="One minute later"'+(t.at===1439?' disabled':''))}</div>
    ${v.mixDeadline!=null?button('allow-'+(v.mixDeadline+1-t.at),'Replan for '+hh(v.mixDeadline+1),'textbutton'):limit.status==='limited'?button(t.at>limit.time?'restore':'stress',t.at>limit.time?'Try the cutoff':'Test one minute late','textbutton'):button('edit','Edit the inputs','textbutton')}</div></section>`
  }
  const margin=p.need==='pair'&&v.when===p.now&&v.qty>0&&p.jobs.some(j=>j.qty>j.held)?
    '<div class="proofline"><div><strong>What if one piece is missing?</strong> Check the whole queue before lending.</div>'+button('margin','Check the margin '+icon('arrow'),'outline')+'</div>':''
  const shift= isWait(p)?`<div class="proofline shift"><div><strong>What if the school has already left?</strong> The driver is five minutes late. Take over at the desk.</div>${button('drill','Try the practice shift '+icon('arrow'),'outline','aria-label="Try the practice shift in a new tab"')}</div>`:''
  if(isShelfCase(p))return `<section class="risk source-note"><div><div class="eyebrow">Bengaluru · 2018</div>
    <h3>Two loans. One <em>what if?</em></h3>
    <p>A <a href="${ecoReport}" target="_blank" rel="noopener noreferrer">Times of India report</a> describes Eco Frenz buying 1,000 dinner plates and 2,000 water glasses. It also reports lending 600 plates and 150 tumblers for separate events.</p>
    <p>Here we assume those types match, all stock starts ready, and both loans overlap. We invented the times and the 450-set request. The report describes no such shortage. Bowls and other types are outside this calculation.</p></div>
    <div>${button('edit','Change the numbers','outline')}</div></section>`
  const notice=isWait(p)?`<div class="proofline"><div><strong>One missing tumbler. Two outcomes.</strong> In another shift, a count 30 minutes earlier changes the answer.</div>${button('timing','Compare both timings '+icon('arrow'),'link')}</div>`:''
  const both=isWait(p)?'<div class="proofline"><div><strong>Late and one piece short?</strong> On another shift, test both risks together before you promise.</div>'+button('both','Test both risks '+icon('arrow'),'outline')+'</div>':''
  return panel+both+margin+shift+notice+`<div class="proofline"><div><strong>Is it ever worth waiting?</strong> Compare three ways to run one station.</div>${button('compare','Explore 9,600 simulations '+icon('arrow'),'link')}</div>
  <div class="proofline"><div><strong>Try a real allocation.</strong> Three groups, 100 steel glasses and a question about a fourth.</div>${button('glasses','Check the 2018 figures '+icon('arrow'),'link')}</div>
  <div class="notebook"><div><h3>Why a tableware bank?</h3>
   <p>Bengaluru’s <a target="_blank" rel="noopener noreferrer" href="${kinds.sets.href}">Let’s Be The Change</a> lends steel tableware and checks returns. At a <a target="_blank" rel="noopener noreferrer" href="${kinds.cups.href}">school festival in Carterton</a>, reusable dishes ran out and some cups were too small.</p>
   <p>All counts, bookings, work times and decisions here are illustrative. No live inventory, hygiene assessment or measured waste savings.</p></div>
   <div>${button(p.kind==='sets'?'cups':'sets','Try '+(p.kind==='sets'?'the cup-size example':'the plate bank')+icon('arrow'),'outline')}
   ${button('method','Read the method','textbutton')}</div></div>`
}
export function tableHTML(cols,rows,caption){
  return `<div class="table-wrap" role="region" aria-label="${caption}" tabindex="0"><table><caption class="sr">${caption}</caption><thead><tr>${cols.map(t=>'<th scope="col">'+t+'</th>').join('')}</tr></thead><tbody>${rows.map(cols=>'<tr>'+cols.map((t,i)=>i===0?'<th scope="row">'+t+'</th>':'<td>'+t+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`
}
export function auditContent(v){
  const {p,r,mode,plan,draw,rows,full,when}=v
  const info=kinds[p.kind]
  const cell=n=>n<0?'<b class="neg">'+numberText(n)+'</b>':n
  const action=plan.max<0?'Confirmed pickups only':mode==='later'?'Pickup moved to '+hh(when):'If '+nUnits(p,p.qty)+' leave at '+hh(when)
  const tight=rows.find(x=>x.leftA<0||x.leftB<0)
  return `<h3>${action}</h3><p>${plan.max<0?'New loan excluded.':pieces(p,draw.a,draw.b)+' in the request.'} ${tight?'The first shortage appears at '+hh(tight.time)+'. Negative balances show why this plan fails.':'All balances stay at or above zero if every forecast release clears.'}</p>
  ${tableHTML(['Time','Movement',info.letters[0]+' ±',info.letters[1]+' ±',info.letters[0]+' left',info.letters[1]+' left'],rows.map(row=>[hh(row.time),taskName(p,row),numberText(row.a),numberText(row.b),cell(row.leftA),cell(row.leftB)]),'Projected stock')}
  <p class="small">${info.letters[0]} = ${info.a}. ${info.letters[1]} = ${info.b}. Same-minute releases count before collections.</p>
  <h3>What else fits?</h3>
  <p>${r.tried} distinct crate ${r.tried===1?'order':'orders'} checked. ${r.max<0?'None can meet the existing pickups.':'At most '+nUnits(p,r.max)+' could go now. '+(r.earliest===null?'A full offer is impossible with this stock.':'Earliest full offer at '+hh(r.earliest)+'.')}</p>
  <div class="actions">${button('csv',icon('download')+(tight?' Rejected scenario CSV':' Forecast CSV'),'outline')}${button('method','Method','textbutton')}</div>`
}
