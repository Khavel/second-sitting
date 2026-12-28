import {parseClock,hh,kinds,piece,unit,tag} from './model.mjs'
import {unpackDesk,taskName,countDesk,pieces} from './handoff.mjs'
import {queueInstruction,bufferIndex,queueChoices,shelfBrief,recover,revise,fitSpares,proposedOrder,shiftNote} from './recovery.mjs'
import {drillToken,practiceStart,carryShift,receiveShift,correctCheck,trialShift} from './checkpoint.mjs'

const seed='__SEED__'
const slip=document.getElementById('slip')
const el=id=>document.getElementById(id)
const logo='<svg aria-hidden="true" viewBox="0 0 52 42" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><g transform="rotate(-8,24,21)"><ellipse cx="22" cy="14" rx="19" ry="6"/><path d="M3 19q1 7 19 7t19-7M3 25q1 7 19 7t19-7M5 31q1 7 17 7t17-7"/></g><path d="M40 1q0 7 7 7-7 0-7 7 0-7-7-7 7 0 7-7" fill="#ed4420" stroke="#ed4420"/></svg>'
const act=(id,text,cls='')=>`<button type="button" class="${cls}" id="${id}">${text}</button>`
const textFor=(p,r)=>pieces(p,Math.abs(r.a),Math.abs(r.b))
const goingOut=r=>r.why==='extra'||r.why==='firm'
let manifest,done,paused,preview,practice,verify
const swapDrill=m=>practice===true&&m.key===drillToken('swap')
const spareDrill=m=>practice===true&&m.key===drillToken('spares')
const study=()=>typeof practice==='string'
const openFile='<input id="shiftFile" type="file" accept=".json,application/json" hidden>'+act('openShift','Open shift file')
let counting=false,adjust=null,routeIndex=0
let restored=false,undoPending=false
const entry=()=>seed||location.hash.slice(1)
const packCurrent=()=>carryShift(manifest,done,practice,paused?(preview?.change||true):null)
function remember(){
  // Reload recovery belongs to this history entry. URLs and other tabs
  // stay unchanged. A manual handover still requires the latest copy.
  try{
    const active=paused||verify||done>practiceStart(manifest,practice)||manifest.notes?.length
    if(active)history.replaceState({slip:entry(),recount:counting,record:packCurrent()},'')
    else if(history.state?.slip===entry())history.replaceState(null,'')
    return active?'This tab can restore checked lines and holds on reload. Save a shift file before leaving.':'Checked lines and holds will be saved in this tab’s history.'
  }catch{
    try{history.replaceState(null,'')}catch{}
    return 'Reload recovery unavailable. Save shift notes before leaving.'
  }
}
function acceptCopy(code,local=false){
  const saved=receiveShift(code)
  routeIndex=saved.practice==='five'?bufferIndex(saved.preview):Number(defaultEarly(saved.preview))
  counting=false;adjust=null
  manifest=saved.manifest;done=saved.done;practice=saved.practice
  preview=saved.preview;paused=saved.paused;verify=true;restored=local;undoPending=false
  drawSlip(false)
}
function loadSlip(restart=false){
  try{
    restored=false;undoPending=false;counting=false;adjust=null
    const reset=typeof restart==='string'
    let key=reset?restart:entry()
    let last
    try{last=history.state}catch{}
    if(!reset&&last?.slip===key&&last.record){
      acceptCopy(last.record,true)
      if(last.recount&&paused&&!preview){verify=false;counting=true;drawSlip(false)}
      return
    }
    if(key.startsWith('carry=')){acceptCopy(key.slice(6));return}
    if(key==='takeover'){
      const d=trialShift('trial.2433.short1')
      manifest=d.manifest;done=d.done;practice=key;verify=false;paused=true;preview=null;counting=true
      drawSlip(false)
      return
    }
    if(key==='room'||key==='five'||key.startsWith('trial.')){
      const trial=trialShift(key)
      practice=key;verify=false
      manifest=trial.manifest;done=trial.done
      recalc(trial.change)
      drawSlip(false)
      return
    }
    practice=['drill','swap','spares'].includes(key)
    if(practice)key=drillToken(key)
    verify=false
    manifest=unpackDesk(key)
    done=practiceStart(manifest,practice)
    paused=false;preview=null
    drawSlip(false)
  }catch{
    manifest=null
    slip.innerHTML='<header><b class="brand">'+logo+'Second Sitting</b></header><h1>Open a complete slip</h1><p>The plan is missing or can’t protect all the pickups. Ask for a new copy.</p>'
    slip.innerHTML+='<div class="toolbar">'+openFile+'</div><p id="problem" role="alert" hidden></p>'
    if(location.protocol.startsWith('http'))slip.innerHTML+='<p><a href="/">Return to the planner</a> · <a href="/desk#drill">Try a sample shift</a></p>'
  }
}
function nextCard(m,i,r){
  const {p}=m
  if(!r)return '<small>Complete</small><h2>All lines checked</h2><p>Keep this summary with the shift notes.</p>'
  const name=taskName(p,r)
  const release=r.why==='release'
  const out=goingOut(r)
  const overlap=out&&m.events.slice(i+1).find(x=>x.why==='release'&&x.start<r.time&&x.time>r.time)
  const during=overlap?'<p class="wait">Start '+tag(p,overlap.id)+' at '+hh(overlap.start)+'. It is still being checked at pickup time. Use shelf stock only.</p>':''
  const underway=release&&m.events[i-1]?.time>r.start
  const wait=release&&m.waits.find(w=>w.id===r.id)
  const range=release?`<div class="timing"><span><small>Start</small><time>${hh(r.start)}</time></span><span><small>Ready by</small><time>${hh(r.time)}</time></span></div>`:''
  const brief=release?'Confirm only when all listed pieces have cleared and reached the counter.':out?'Check the actual count and time. Mark this only after the pieces leave.':'Count only cleared, packed pieces on the shelf.'
  const ok=out?'Pickup completed':release?'Ready at '+hh(r.time):'Count and time match'
  const label=practice===true&&done===practiceStart(m,practice)&&!m.notes
  if(label&&spareDrill(m))return `<small>14:05 · Both crates still waiting</small>
    <h2>Can plates cover a tumbler shortage?</h2>
    <p>Only one crate can clear by 14:40. Start P1 first and you’ll be 30 tumblers short.</p>
    <p>There are <strong>60 spare plates</strong> in a separate box. No spare tumblers. Can you keep the pickup?</p>
    ${act('drillSpares','Check the spare plates →','main')}
    ${act('pause','Enter a different change','minor')}`
  return `<small>Step ${i+1} of ${m.events.length}${release?' · '+(r.time-r.start)+' min':' · '+hh(r.time)}</small>
    <h2>${name}</h2><p><strong>${textFor(p,r)}</strong></p>
    ${during}${underway?'<p class="wait">This crate should already be in progress. If it hasn’t started, pause and update the start time.</p>':wait?'<p class="wait">Wait until <b>'+hh(wait.until)+'</b> for '+tag(p,r.id)+'. Keep the station free.</p>':''}${range}
    ${label&&swapDrill(m)?'<p>It’s 14:45. Only <b>59</b> tumblers cleared. The original queue gives us 239 for 240 people. Can we keep the booking?</p>'+act('drillCount','Count 59 and recheck →','main'):
      label?'<p>The driver gets here at <b>14:55</b>. T1 hasn’t started. Which pickup can still move?</p>'+act('drillDelay','Pause · 5 min late →','main')+act('drillCount','Try one missing tumbler','minor'):
      '<p class="quiet">'+brief+'</p>'+act('confirm',ok,'main')}
    ${act('pause',label?'Enter a different change':'Delay or count mismatch','minor')}`
}
const box=(id,label,v,max)=>`<label>${label}<input id="${id}" type="number" step="1" min="0" max="${max}" required inputmode="numeric" value="${v}"></label>`
function handoverCard(m){
  const k=kinds[m.p.kind],prev=m.events[done-1]
  const demo=practice==='takeover'&&!m.notes&&done===3
  const at=adjust?.at??prev.time
  const a=adjust?.a??(demo?120:''),b=adjust?.b??(demo?59:'')
  return `<small>Shift Takeover · Before the next check</small>
    <h2>Does the shelf match?</h2>
    <p>${demo?'You count 120 plates and <strong>59 tumblers</strong>. The slip says 60. Can you still serve 180 at 15:15?':'Confirm the latest copy and completed pickups. Count ready pieces only. Differences appear as you type.'}</p>
    <div class="spares">${box('shelfA','Counted '+k.a,a,999999)}${box('shelfB','Counted '+k.b,b,999999)}</div>
    <label>Station free after recount<input id="shelfTime" type="time" required value="${verify?'':hh(at).slice(0,5)}"></label>
    <label class="tick"><input id="nextDay" type="checkbox" ${at>=1440?'checked':''}> Following day</label>
    <p class="quiet">Last confirmed at ${hh(prev.time)}. No crate may be in progress. Check the time before continuing.</p>
    ${act('checkShelf','Compare with the slip →','main')}
    <div id="differences" aria-live="polite"></div>
    ${act('exitShelf','Cancel recount · Keep on hold','minor')}`
}
function compareShelf(auto=false){
  const m=manifest,{a,b}=countDesk(m,done)
  const x=num('shelfA'),y=num('shelfB')
  const at=parseClock(el('shelfTime').value)+(el('nextDay').checked?1440:0)
  const change={kind:'shelf',a:x,b:y,at}
  const target=el('differences')
  target.innerHTML=''
  el('problem').hidden=true
  const s=recover(m,done,change)
  const missing=a-x+b-y
  target.innerHTML=`<div class="option"><h3>${missing?'Short by '+pieces(m.p,a-x,b-y):'Both counts match'}</h3>
    <p>${missing?'Recount before changing the slip. Completed pickups stay locked.':'Keep all completed lines.'} Confirm the station is free at ${hh(at)}.</p>
    ${act('applyShelf',missing?'Recount confirmed · Check pickup':'Confirm time and check pickup')}</div>`
  adjust=change
  el('checkShelf').hidden=true
  if(!auto)el('applyShelf').focus()
}
function pauseCard(m,r){
  let body=''
  if(r.why==='opening'){
    const k=kinds[m.p.kind]
    body=box('a','Ready '+k.a,r.a,9999)+box('b','Ready '+k.b,r.b,9999)+act('recount','Check corrected stock','main')
  }else if(r.why==='release'){
    const name=tag(m.p,r.id)
    const min=Math.max(0,(m.events[done-1]?.time??r.start)-r.start)
    const max=Math.min(2159-r.start,Math.max(1439-r.start,90))
    if(max>=Math.max(min,1))body=`<h3>${name} hasn’t started</h3>
      <p class="quiet">No crate in progress. Start the remaining work this many minutes after ${hh(r.start)}. Check other arrivals are unchanged.</p>
      ${box('lateness','Minutes late',Math.min(max,Math.max(5,min)),max)}
      ${act('delay','Recheck from '+hh(r.start+Math.min(max,Math.max(5,min))),'main')}<hr>`
    body+=`<h3>${name} has finished</h3>
     <p class="quiet">Due at ${hh(r.time)}. Record the actual result. Set uncleared pieces aside.</p>
     ${box('over','Minutes past '+hh(r.time),0,Math.min(180,2879-r.time))}
     ${box('cleared','Cleared out of '+(r.a+r.b),r.a+r.b,r.a+r.b)}
     ${act('count','Check finish at '+hh(r.time),'minor')}`
  }else body='<p>Keep these pieces at the desk. Confirm the stock, the time and the collection with the organiser. Use the shift notes below to agree on a new plan.</p>'
  return `<small>On hold · ${taskName(m.p,r)}</small><h2>What changed?</h2>${body}
   <p class="quiet" style="margin-top:14px">If other crates or bookings changed too, stop and recount with the organiser.</p>
   ${act('resume','False alarm · Back to the check','minor')}`
}
function spareAdvice(s,a,b){
  if([a,b].some(n=>!Number.isInteger(n)||n<0||n>39996))return '<p>Enter both counts, including any zeros.</p>'
  const {p}=s.original
  const pick=fitSpares(s,{a,b})
  if(!pick){
    const gaps=s.options.map(o=>({a:Math.max(o.backup.a-a,0),b:Math.max(o.backup.b-b,0)}))
      .sort((x,y)=>(x.a+x.b)-(y.a+y.b))
    const best=gaps.filter((x,i)=>!gaps.slice(0,i).some(y=>y.a<=x.a&&y.b<=x.b))
    return `<p><b>Still short.</b> To keep the times, try adding ${best.slice(0,3).map(g=>textFor(p,g)).join(' or ')}. Hold the handover.</p>`
  }
  const extra=textFor(p,pick.backup)
  const due=s.pickups[0].time
  const ready=pick.steps.filter(r=>r.time<=due)
  const underway=pick.steps.find(r=>r.start<due&&r.time>due)
  const start=ready.length?'Check '+ready.map(r=>tag(p,r.id)+' by '+hh(r.time)).join(', then ')+'.':'Use the shelf count at pickup.'
  const after=underway?' '+tag(p,underway.id)+' will still be in progress at pickup.':''
  return `<p><b>Use ${extra}.</b> ${start}${after}</p>${act('keepMix','I counted '+extra)}`
}
function sparePanel(m,s,timing){
  const k=kinds[m.p.kind]
  const a=spareDrill(m)&&!m.notes&&s.from===845?60:0
  const routes=s.options.map(o=>textFor(m.p,o.backup))
  const summary=routes.length<=3?'Use '+routes.join(' or ')+'.':routes.length+' possible combinations.'
  return `<div class="option"><h3>${timing}</h3>
    <p>${summary} Count only spare pieces <b>outside</b> the shelf total.</p>
    <div class="spares">${box('spareA','Extra '+k.a,a,39996)}${box('spareB','Extra '+k.b,0,39996)}</div>
    <div id="mix" aria-live="polite">${spareAdvice(s,a,0)}</div></div>`
}
// Preview the buffer first when a single extra minute would miss the booking.
function defaultEarly(s){
  return !!s?.early&&s.onTime.ready===s.pickups[0].time
}
function compareOrders(s){
  const first=s.pickups[0],choices=queueChoices(s,true),target=bufferIndex(s),due=hh(first.time)
  const rows=choices.map(({name,ready,margin,swaps,queue,stock},i)=>{
    const selected=routeIndex===i
    return `<button id="${i===2?'bufferView':i?'earlyView':'fewView'}" class="route" type="button" aria-pressed="${selected}">
      <span class="routeTitle"><b>${name}</b><strong>${margin?margin+' min spare':'0 min spare'}</strong></span>
      <span>Ready ${hh(ready)} · ${swaps} adjacent swap${swaps===1?'':'s'}</span>
      <span class="path">${queue}</span><span>${stock} at ${due}</span></button>`
  }).join('')
  const active=choices[routeIndex]
  const goal=choices[target]
  const why=s.buffer?'At least 5 min spare with the fewest swaps. '+goal.name+' leaves '+goal.margin+' min.':'Five minutes is impossible. Best available margin is '+goal.margin+' min.'
  const stress5=choices.map(c=>'<p><b>'+c.name+'</b> · '+hh(c.ready+5)+' · '+(c.margin>=5?(c.margin-5)+' min spare':(5-c.margin)+' min late')+'</p>').join('')
  const proof=choices.map(c=>'<p><b>'+c.name+'</b> · '+hh(c.ready+1)+' · '+(c.margin?c.margin===1?'just in time':(c.margin-1)+' min spare':'1 min late')+'</p>').join('')
  return `<small>On hold · ${s.tried.toLocaleString('en-US')} orders checked</small>
    <h2>Which order for ${due}?</h2>
    <p>${s.note} ${s.pickups.length===1&&s.change.kind==='shelf'?shelfBrief(s)[1]+' for '+pieces(s.original.p,-first.a,-first.b)+'. ':''}All options keep every booking.</p>
    <p>${why}</p>
    <div class="routes">${rows}</div>
    <details class="stress"><summary>What if the last required check takes five more minutes?</summary>${stress5}<p>Next pickup only. Stop and recalculate after any delay.</p></details>
    <details class="stress"><summary>What if the last required check takes one more minute?</summary>
    ${proof}<p>For the ${due} pickup only. If a check runs late, pause and recalculate.</p></details>
    ${act('keep','Confirm · '+active.name,'main')}
    <p class="quiet">${practice?'Practice only. ':''}Times assume a ${hh(s.from)} restart. Verify before confirming.</p>
    ${act('back','Change the details','minor')}`
}
function decisionCard(m,s){
  if(s.early)return compareOrders(s)
  const {p}=m,{onTime:o,later:l}=s
  const brief=s.change.kind==='shelf'?shelfBrief(s):null
  const demoTime=brief&&practice==='takeover'&&!m.notes&&s.stock.a===120&&s.stock.b===59&&[855,856].includes(s.from)
  const gap=o&&(o.backup.a+o.backup.b)
  const oldGap=s.printed.backup
  const diff=o?.steps.findIndex((r,i)=>r.id!==s.ids[i])??-1
  const rescued=!gap&&o&&diff>=0&&oldGap.a+oldGap.b>0
  const headline=brief?brief[0]:o?gap?'Two ways forward':rescued?'Swap the crates':'Keep every pickup':'Original time missed'
  const reorder=rescued?'The original order is short by '+textFor(p,oldGap)+'. Check <b>'+tag(p,o.steps[diff].id)+' before '+tag(p,s.ids[diff])+'</b>. No extra stock needed.':''
  const steps=choice=>choice.steps.slice(0,2).map(r=>tag(p,r.id)+' '+hh(r.start)+'–'+hh(r.time)).join('  ·  ')
  const instructions=o?gap?'To keep every time, count these extra pieces before continuing.':queueInstruction(s):'A time has passed. Extra stock can’t restore it.'
  const timing=o&&s.pickups.length===1?'Keep '+hh(s.pickups[0].time):'Keep all times'
  const panel=(name,note,cta,choice)=>`<div class="option"><h3>${name}</h3><p>${note}</p>${steps(choice)?'<p class="small">'+steps(choice)+'</p>':''}${cta}</div>`
  return `<small>On hold · ${s.tried} crate ${s.tried===1?'sequence':'sequences'} checked</small>
    <h2>${brief?brief[0]:s.options.length>1?'Which spares do you have?':gap&&!l?'Extra stock needed':headline}</h2><p class="quiet">${s.note}</p>
    ${o?.ready!==undefined?'<p>'+ (s.buffer?'Five-minute target met. ':'Five-minute target unavailable. Best finish · ')+hh(o.ready)+' · '+(s.pickups[0].time-o.ready)+' min spare.</p>':''}
    ${brief?'<div class="proof">'+brief.slice(1).map(l=>'<p>'+l+'</p>').join('')+'</div>':''}
    ${s.options.length>1?sparePanel(m,s,timing):o?panel(timing,gap?'You need <b>'+textFor(p,o.backup)+'</b> extra, ready now.':reorder||instructions,act('keep',gap?'I counted the extra stock':brief?.[0]==='Keep the order'?'Confirm · Keep the order':'Use revised queue'),o):'<p>'+instructions+'</p>'}
    ${l?panel('Ask for <em>'+hh(l.time)+'</em>',taskName(p,l.pickup)+' moves '+l.delay+' min from '+hh(l.oldTime)+'. No extra pieces.',act('agree','They agreed to '+hh(l.time)+' →'),l):
      !o||gap?'<p>One pickup change alone cannot solve this. Ask the organiser.</p>':''}
    <p class="quiet" style="margin-top:12px">${practice?'Practice only. ':''}Nothing changes until you confirm. Recheck if the station can’t start at ${hh(s.from)}.</p>
    ${demoTime?act('minuteRecount',s.from===855?'What if the recount takes a minute?':'Compare the 14:15 start','minor'):''}
    ${act('back','Change the details','minor')}`
}
function runningOrder(m,i,draft=false){
  const {p,events,waits}=m
  return events.map((r,j)=>{
    const release=r.why==='release',out=goingOut(r)
    const wait=release&&waits.find(w=>w.id===r.id)
    const range=(release?hh(r.start)+'–':'')+hh(r.time)
    const before=wait?`<li class="pause ${j<i?'done':''}"><time>${hh(wait.from)}–${hh(wait.until)}</time><span>Wait for ${tag(p,r.id)}</span></li>`:''
    return before+`<li class="${j<i?'done':draft&&r.why==='backup'?'conditional':!draft&&j===i?'next':''}" ${!draft&&j===i?'aria-current="step"':''}><time>${range}${r.was!==undefined?'<small class="was">Was '+hh(r.was)+'</small>':''}</time>
      <span><b>${taskName(p,r)}${r.corrected?' · recounted':''}</b>${r.why==='shelf'&&!r.a&&!r.b?'No change':textFor(p,r)}</span>
      <i>${j<i?'<span aria-label="Checked">✓</span>':r.why==='shelf'?'Count':out?'Out':'In'}</i></li>`
  }).join('')
}
function showProposal(){
  const a=el('spareA').valueAsNumber,b=el('spareB').valueAsNumber
  const draft=[a,b].every(n=>Number.isInteger(n)&&n>=0&&n<=39996)?proposedOrder(preview,{a,b}):null
  const target=el('proposal')
  if(!draft){target.hidden=true;el('printed').hidden=false;return}
  const pickup=draft.events.slice(done).find(goingOut)
  const before=pieces(draft.p,pickup.leftA-pickup.a,pickup.leftB-pickup.b)
  target.innerHTML=`<div class="row"><h2>Proposed order</h2><small>On hold</small></div>
    <p class="summary">If you count ${textFor(draft.p,draft.backup)}, you’ll have <b>${before}</b> for ${hh(pickup.time)}. Confirm before continuing.</p>
    <ul>${runningOrder(draft,done,true)}</ul>`
  el('printed').hidden=true
  target.hidden=false
}
function checkBack(m){
  const r=m.events[done-1],s=countDesk(m,done-1)
  return `<small>Check the handover</small><h2>Did the pieces leave?</h2>
   <p>${taskName(m.p,r)} · ${textFor(m.p,r)} at ${hh(r.time)}. Undo only if the pieces never left. The shelf would return to <b>${pieces(m.p,s.a,s.b)}</b>.</p>
   ${act('cancelUndo','Keep pickup completed','main')}${act('neverLeft','These pieces never left · Undo','minor')}`
}
function drawSlip(focus=true){
  const m=manifest,{p,n,time,events}=m
  const {a,b,next}=countDesk(m,done)
  const issued=events.slice(0,done).some(r=>r.why==='extra')
  const offer=n+' '+unit(p,n)
  const heading=counting?'Can you keep the pickup?':issued?offer+' already out.':offer+' at '+hh(time)
  const sub=counting&&issued?offer+' already out at '+hh(time)+'.':issued?'The new pickup left at '+hh(time)+'. Its pieces stay out of stock.':n!==p.qty?'Partial offer. The request was for '+p.qty+'.':'Confirm the collection before handing anything over.'
  const memory=remember()
  const eligible=(m.journal?.length||0)<12&&done>0&&events.slice(done).some(goingOut)&&!paused&&!undoPending
  const takeover=eligible?act('takeover','Shift Takeover · Check shelf'):''
  const action=counting?handoverCard(m):verify?`<small>${restored?'Shift restored':'Handover'} · Check before continuing</small><h2>${done} ${done===1?'line':'lines'} recorded</h2>
    <p>${paused?'<b>Still on hold. Do not hand over any pieces.</b> ':''}Confirm the day, shelf and checked pickups. ${restored?'Use only the latest copy.':'Check with the last volunteer and retire the older copy.'} No changes are synced.</p>${act('accept',restored?'I checked the saved shift':'Counts and times match · Resume','main')}${eligible&&!restored?'<hr>'+handoverCard(m):takeover}`:
    undoPending?checkBack(m):preview?decisionCard(m,preview):paused?pauseCard(m,next):nextCard(m,done,next)
  const inv=preview?.stock??{a,b}
  const pending=(preview?.pickups??events.slice(done)).filter(goingOut)
  const due=pending.length===1?`<p class="small"><b>${taskName(p,pending[0])} at ${hh(pending[0].time)}</b> · ${textFor(p,pending[0])}</p>`:''
  const intro=practice==='five'?'Five-minute buffer · Simulation':practice==='room'?'Seven minutes · Simulation':practice==='takeover'?'Shift Takeover · Simulation':study()?'Grid line '+practice.split('.')[1]+' · Simulation':practice?'Bengaluru · Simulation':m.notes?'Revised slip':'Tableware bank'
  const note=(practice?'PRACTICE ONLY\n':'')+(study()?intro+'\n':'')+(verify?'UNVERIFIED COPY\n':'')+(paused&&!preview?'ON HOLD / DO NOT HAND OVER\n':'')+shiftNote(m,done,preview)
  const links=location.protocol.startsWith('http')
  const transfer=verify||undoPending||counting?'':!done&&!paused?openFile:
   `<section><b>Pass to the next volunteer</b><p class="quiet">Share counts and times only with the team. Retire the old copy.</p>
   <div class="toolbar">${act('saveShift','Save shift file')}${links?act('carryLink','Copy handover link'):''}</div><input aria-label="Handover link" readonly id="carryURL" hidden></section>`
  slip.innerHTML=`<header><div class="brand">${logo}Second Sitting</div><small class="${practice?'tag':''}">${practice?'Practice shift':'Desk slip'}</small></header>
   <div class="split"><section>
    <div class="subject"><div class="over">${intro}</div>
    <h1 id="mainTitle" tabindex="-1">${heading}</h1><p>${practice&&issued?(study()||swapDrill(m)?'The first group':'The school')+' collected at '+hh(time)+'. Its sets can’t be counted again.':sub}</p>${due}</div>
    ${m.records?'<div class="log"><b>One Check Left · Original decision</b>'+m.records.map(t=>'<p>'+t+'</p>').join('')+'</div>':''}
    ${m.notes?.length?'<div class="log">'+m.notes.map(t=>'<p>'+t+'</p>').join('')+'</div>':''}
    <div class="stock" role="status"><small>${counting?'Expected on shelf':preview?'Revised count':'On shelf'}</small><b>${done||preview?pieces(p,inv.a,inv.b):'Not counted yet'}</b></div>
    <section id="task" class="${paused||undoPending?'hold':next?m.notes?'changed':'':'done'}" tabindex="-1">${action}<p id="problem" role="alert" hidden></p></section>
    <div class="toolbar">${verify?'':takeover}${act('copy','Copy shift notes')}${act('print','Print slip')}
      ${done>Math.max(practiceStart(m,practice),m.floor||0)&&!paused&&!verify&&!undoPending?act('undo',goingOut(events[done-1])?'Correct pickup':'Undo last check','plain'):''}
      ${practice?act('restart','Restart drill','plain'):''}</div>
    <p id="message" role="status"></p>
    <details id="notes"><summary>Read shift notes</summary><textarea rows="7" readonly aria-label="Shift notes">${note}</textarea></details>
    ${transfer}
    <p class="small">${practice==='takeover'||practice==='room'||practice==='five'?'Practice shift. The loan and P1 are complete.':study()?'Training example. All lines before the first tumbler crate are pre-checked.':practice?spareDrill(m)?'Training example. The first handover is pre-checked.':'Training example. The first handover, P1 and P2 are pre-checked.':'Check the date and latest copy with the team.'} Local times. +1 means tomorrow. ${memory} Re-enter unconfirmed inputs.</p>
    ${practice?act('other','Try another shift · '+(swapDrill(m)?'Spare plates':spareDrill(m)?'Late driver':'No spares')+' →','plain'):''}
   </section>
   <section class="sheet"><div id="proposal" hidden></div><div id="printed"><div class="row"><h2>${paused?'Original order':'Running order'}</h2><small>${done} / ${events.length}</small></div>
   ${paused?'<p class="summary">Paused · Original schedule below. Hold all handovers.</p>':spareDrill(m)&&!m.notes?'<p class="summary">Original schedule · The station opened five minutes late. Recheck before lending.</p>':'<p class="small">Start–ready times for crates. Verify each release before the next pickup.</p>'}
   <div class="track"><i style="width:${100*done/events.length}%"></i></div><ul>${runningOrder(m,done,paused)}</ul></div></section></div>
   <footer class="small"><span>One station. Nothing clears automatically. Stop for a recount if the work or the stock differs.</span>${!seed?'<a href="/" target="_blank" rel="noopener">Open planner</a>':''}</footer>`
  if(el('spareA'))showProposal()
  else if(!verify&&(preview?.early||preview?.change.kind==='shelf')){
    const order=proposedOrder(preview,{a:0,b:0},routeIndex===2?'buffer':routeIndex===1&&!!preview.early)
    if(order){
      const target=el('proposal')
      const choice=queueChoices(preview,true)[routeIndex]
      const heading=choice?choice.name:'Proposed order'
      const info=choice?'Ready at '+hh(choice.ready)+' · '+choice.margin+' min to spare. Confirm before continuing.':'The shelf check is pending. Confirm before continuing.'
      target.innerHTML='<div class="row"><h2>'+heading+'</h2><small>Preview</small></div><p class="summary" aria-live="polite">'+info+'</p><ul>'+runningOrder(order,done,true)+'</ul>'
      target.hidden=false;el('printed').hidden=true
    }
  }
  if(focus){
    const t=el('task')
    t.focus({preventScroll:true})
    if(t.getBoundingClientRect().top<0||t.getBoundingClientRect().bottom>innerHeight)t.scrollIntoView({block:'start'})
  }
}
function num(id){
  const f=el(id)
  if(!f.checkValidity()||!Number.isInteger(f.valueAsNumber)){f.focus();throw Error('Use a whole number between '+f.min+' and '+f.max+'.')}
  return f.valueAsNumber
}
function recalc(change){
  preview=recover(manifest,done,change)
  routeIndex=practice==='five'?bufferIndex(preview):Number(defaultEarly(preview))
  paused=true
}
let compareTimer
slip.addEventListener('input',e=>{
  const f=e.target,n=f.valueAsNumber
  if(verify&&el('differences')){
    verify=false;counting=true;paused=true;restored=false
    el('accept').hidden=true;remember()
  }
  if(counting){
    adjust=null;el('differences').innerHTML='';el('problem').hidden=true
    el('checkShelf').hidden=false
    clearTimeout(compareTimer)
    if(['shelfA','shelfB','shelfTime'].every(id=>el(id).value&&el(id).checkValidity()))
      compareTimer=setTimeout(()=>{
        if(!counting||!f.isConnected)return
        try{compareShelf(true)}catch(e){el('problem').textContent=e.message;el('problem').hidden=false}
      },145)
    return
  }
  if(f.id==='spareA'||f.id==='spareB'){
    el('mix').innerHTML=spareAdvice(preview,el('spareA').valueAsNumber,el('spareB').valueAsNumber)
    showProposal()
    return
  }
  if(f.id==='over'){
    el('count').textContent=f.checkValidity()&&Number.isInteger(n)?'Check finish at '+hh(manifest.events[done].time+n):'Check the finish time'
    return
  }
  if(f.id!=='lateness')return
  el('delay').textContent=f.checkValidity()&&Number.isInteger(n)?'Recheck from '+hh(manifest.events[done].start+n):'Recheck the start time'
})
slip.addEventListener('change',async e=>{
  if(e.target.id!=='shiftFile'||!e.target.files?.length)return
  const file=e.target.files[0]
  e.target.value=''
  try{
    if(file.size>5500)throw Error('Large file.')
    const data=JSON.parse(await file.text())
    if(!manifest||!done)acceptCopy(data.shift)
  }catch{
    el('problem').hidden=false
    el('problem').textContent='Use a complete shift file from the desk. Planner files open under Share plan.'
  }
})
slip.addEventListener('click',async e=>{
  if(!e.target.closest('button')||e.detail>1)return
  const id=e.target.closest('button')?.id||e.target.id
  try{
    if(id==='openShift'){el('shiftFile').click();return}
    if(!manifest)return
    switch(id){
      case 'print':window.print();return
      case 'restart':if(practice){loadSlip(study()?practice:swapDrill(manifest)?'swap':spareDrill(manifest)?'spares':'drill');el('mainTitle').focus()}return
      case 'other':if(practice){
        const next=swapDrill(manifest)?'spares':spareDrill(manifest)?'drill':'swap'
        if(!seed&&location.hash!=='#'+next)location.hash=next
        else loadSlip(next)
        scrollTo(0,0)
      }return
      case 'accept':verify=false;restored=false;break
      case 'takeover':verify=false;restored=false;counting=true;paused=true;adjust=null;break
      case 'minuteRecount':
        if(practice==='takeover'&&preview?.change.kind==='shelf')recalc({...preview.change,at:preview.from===855?856:855})
        break
      case 'exitShelf':verify=false;paused=true;counting=false;adjust=null;break
      case 'checkShelf':clearTimeout(compareTimer);compareShelf();return
      case 'applyShelf':
        if(!adjust||num('shelfA')!==adjust.a||num('shelfB')!==adjust.b||
          parseClock(el('shelfTime').value)+(el('nextDay').checked?1440:0)!==adjust.at)throw Error('Check the shelf first.')
        recalc(adjust);verify=false;counting=false;adjust=null;break
      case 'saveShift':{
        const file=new Blob([JSON.stringify({shift:packCurrent()})],{type:'application/json'})
        const a=document.createElement('a')
        a.href=URL.createObjectURL(file);a.download='Second-Sitting-Shift.json'
        document.body.append(a);a.click();a.remove()
        setTimeout(()=>URL.revokeObjectURL(a.href),60000)
        el('message').textContent='Open the shift file in a fresh slip. Retire the old copy.'
        return
      }
      case 'carryLink':{
        const input=el('carryURL')
        input.value=new URL('/desk#carry='+packCurrent(),location.origin).href
        input.hidden=false;input.select()
        try{await navigator.clipboard.writeText(input.value);el('message').textContent='Handover link copied. Only use one working copy.'}
        catch{el('message').textContent='Copy the selected link using your browser.'}
        return
      }
      case 'copy':
        try{
          await navigator.clipboard.writeText(el('notes').querySelector('textarea').value)
          el('message').textContent='Shift notes copied. Check them before sharing.'
        }catch{
          el('notes').open=true;el('notes').querySelector('textarea').select()
          el('message').textContent='Copy the selected notes using your browser.'
        }
        return
      case 'confirm':if(!paused&&done<manifest.events.length)done++;break
      case 'undo':{
        const n=correctCheck(manifest,done,practice)
        if(n===null)undoPending=true
        else done=n
        break
      }
      case 'cancelUndo':undoPending=false;break
      case 'neverLeft':if(undoPending)done=correctCheck(manifest,done,practice,true);undoPending=false;break
      case 'back':
        if(preview?.change.kind==='shelf'){adjust=preview.change;counting=true}
        preview=null;paused=true;break
      case 'pause':preview=null;paused=true;break
      case 'resume':preview=null;paused=false;break
      case 'drillDelay':if(practice)recalc({kind:'delay',at:895});break
      case 'drillSpares':if(spareDrill(manifest))recalc({kind:'delay',at:845});break
      case 'drillCount':if(practice)recalc({kind:'count',qty:59});break
      case 'delay':recalc({kind:'delay',at:manifest.events[done].start+num('lateness')});break
      case 'count':recalc({kind:'finish',at:manifest.events[done].time+num('over'),qty:num('cleared')});break
      case 'recount':recalc({kind:'opening',a:num('a'),b:num('b')});break
      case 'fewView':case 'earlyView':case 'bufferView':{
        if(!preview?.early)return
        const open=[...el('task').querySelectorAll('.stress')].map(e=>e.open)
        routeIndex=id==='bufferView'?2:Number(id==='earlyView')
        drawSlip(false)
        el('task').querySelectorAll('.stress').forEach((e,i)=>e.open=open[i])
        el(id).focus({preventScroll:true})
        return
      }
      case 'agree':case 'keep':case 'keepMix':
        manifest=revise(preview,id==='agree'?'later':routeIndex===2?'buffer':preview.early&&routeIndex===1?'early':'onTime',id==='keepMix'?{a:num('spareA'),b:num('spareB')}:undefined)
        done=manifest.floor;preview=null;paused=false
        break
      default:return
    }
    drawSlip()
  }catch(err){
    el('problem').textContent=err.message;el('problem').hidden=false
    el('problem').scrollIntoView({block:'nearest'})
  }
})
window.addEventListener('hashchange',loadSlip)
loadSlip()
