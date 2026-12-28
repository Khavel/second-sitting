import {hh,kinds,piece,unit,tag,decode,encode,bengaluru,tenMinutes,carterton,yelahanka,allIDs,arriving,validatePlan} from './model.mjs'
import {icon} from './art.mjs'
import {callText,nUnits,lookup,displayPlan,isExample} from './view.mjs'
import {intro,board,insight,marginView,auditContent,button,delayPanel,noticeView} from './paint.mjs'
import {editView,jobView,readSingle,readAll,quickView,readQuick,quickTotal,changeQuick} from './forms.mjs'
import {pieceMargin} from './margin.mjs'
import {gridPlan,gridValues} from './grid.mjs'
import {resultGroups,matchingLines,readIndex} from './incidents.mjs'
import {compareNotice} from './timing.mjs'
import {reserveReport,lastCheck} from './reserve.mjs'
import {reserveView,fifthView} from './reserve-view.mjs'
import {combinedRisk,combinedView} from './combined.mjs'
import {fieldPlan} from './field.mjs'
import {deskLink,planFragment,plannerLink,deskContent,shareView,csvFor,offerCsv,saveView,readView,methodView} from './share.mjs'

import {openRegister,readRegister} from './register.mjs'
import {oneDesk} from './one.mjs'
import {handoffPlan} from './bridge.mjs'
import {openScan} from './scan.mjs'

function issueSlip(token){
  const next={token}
  modal('Desk slip',deskContent(next),true)
  activeSlip=next
}
function registerShift(challenge=false){
  openRegister(modal,plan=>{previous=saveView(view);apply(plan,plan.jobs.length?'best':'list')},challenge,issueSlip,token=>openDesk(false,{token}))
}
function scanShift(){
  openScan(modal,plan=>{previous=saveView(view);apply(plan,plan.jobs.length?'best':'list')},()=>modal('Start a new plan',quickView('sets'),true))
}
const $=id=>document.getElementById(id)
const popup=$('pop')
for(const name of ['short1','late5'])sweep.incidents[name]=readIndex(sweep.incidents[name])
let current,calcs,view,draft,toastId,previous,activeSlip
let finalCheck,reserveTest,jointTrial
const say=t=>{$('say').textContent=t}
function toast(text){
  say(text)
  const el=$('toast')
  el.textContent=text;el.hidden=false
  clearTimeout(toastId)
  toastId=setTimeout(()=>{el.hidden=true},2600)
}
function warn(msg){
  const area=popup.open&&popup.querySelector('.problem')||$('warning')
  area.textContent=msg;area.hidden=false
  area.scrollIntoView({block:'nearest'})
}
function paint(plan,mode='list',focus='',group){
  validatePlan(plan)
  const transitions=plan===current&&view?.mode!==mode&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  const before=transitions?new Map([...document.querySelectorAll('.crate')].map(e=>[e.dataset.do,e.getBoundingClientRect()])):null
  if(current!==plan||group)calcs=lookup(plan,group)
  current=plan
  view=displayPlan(plan,calcs,mode)
  const c=callText(view)
  $('warning').hidden=true
  $('brief').innerHTML=intro(plan)
  document.title='Second Sitting · Can we lend '+plan.qty+' more '+unit(plan,plan.qty)+'?'
  $('board').innerHTML=board(view,!!previous)
  $('learn').innerHTML=insight(view)
  const carry=handoffPlan(view), team=$('team')
  team.href='team.html'+(carry?'#plan='+carry.concat(view.plan.max).join('.'):'')
  team.textContent=carry?'Open this plan at two desks · '+(carry[6]===view.plan.max?carry[6]+' available':'reorder for '+carry[6])+' →':'Two desks · Try a separate sample →'
  if(before)document.querySelectorAll('.crate').forEach(el=>{
    const last=before.get(el.dataset.do),now=el.getBoundingClientRect()
    if(!last||!el.animate)return
    const dx=last.left-now.left,dy=last.top-now.top
    if(!dx&&!dy)return
    const arc=Math.abs(dx)>now.width*1.5||dy!==0?-13:6
    el.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate('+(dx/2)+'px,'+(dy/2+arc)+'px)'},{transform:'none'}],{duration:480,easing:'cubic-bezier(.36,0,.24,1)'})
  })
  document.body.dataset.preset=plan.kind
  say(c.heading+' '+c.body)
  if(focus){
    const target=focus==='decision'?$('decision'):document.querySelector('[data-do="'+focus+'"]')
    if(target){
      target.focus({preventScroll:true})
      const b=target.getBoundingClientRect()
      if(b.top<0||b.bottom>innerHeight-60)target.scrollIntoView({block:'center'})
    }
  }
}
function modal(title,content,wide=false){
  popup.classList.toggle('wide',wide)
  $('contents').innerHTML='<div class="topbar"><h2 id="popTitle" tabindex="-1">'+title+'</h2>'+button('close',icon('close'),'round','aria-label="Close"')+'</div><div class="inside">'+content+'</div>'
  if(!popup.open)popup.showModal()
  popup.scrollTop=0
  $('popTitle').focus({preventScroll:true})
}
function apply(plan,mode='list',focus='decision',group){
  if(popup.open)popup.close()
  paint(plan,mode,focus,group)
}
function start(kind){
  if(current&&!isExample(current))previous=saveView(view)
  const sample=['glasses','fourth','manly'].includes(kind)?fieldPlan(kind):kind==='shelf'?yelahanka():kind==='cups'?carterton():kind==='classic'?bengaluru():tenMinutes()
  apply(sample,'list','')
  // Keep the address of a named example in sync. Never put edited
  // quantities into history automatically.
  try{history.replaceState(null,'',location.href.split('#')[0]+(kind==='sets'?'':'#'+kind))}catch{}
  scrollTo({top:0,behavior:'instant'})
}
function fromURL(){
  previous=null
  try{
    if(popup.open)popup.close()
    scrollTo({top:0,behavior:'instant'})
    const hash=location.hash
    if(hash.startsWith('#plan=')){
      const match=hash.match(/^#plan=([A-Za-z0-9_-]+)\.(list|best|later)(?:\.(\d{0,8}))?$/)
      if(!match)throw Error('Missing view.')
      paint(decode(match[1]),match[2],'',match[3]?.split('').map(Number))
    }else if(hash==='#register'||hash==='#register-case'){paint(tenMinutes());registerShift(hash==='#register-case')}
    else if(hash==='#one-check'){paint(tenMinutes());oneDesk(modal,null,0,issueSlip)}
    else if(hash==='#scan'){paint(tenMinutes());scanShift()}
    else if(hash==='#new'||hash==='#new-cups'){
      paint(hash==='#new'?tenMinutes():carterton())
      modal('Start a new plan',quickView(current.kind),true)
    }else if(hash==='#shelf')paint(yelahanka())
    else if(['#glasses','#fourth','#manly'].includes(hash))paint(fieldPlan(hash.slice(1)))
    else if(hash==='#cups'||hash==='#festival')paint(carterton())
    else if(hash==='#late'||hash==='#offer')paint(arriving(tenMinutes(),[3,4,5],891),hash==='#late'?'best':'later')
    else if(hash==='#classic')paint(bengaluru())
    else if(hash==='#compare'){paint(tenMinutes());compare()}
    else if(hash==='#replay'){paint(tenMinutes());replayPicker()}
    else if(hash==='#timing'){paint(tenMinutes());showNotice(5403)}
    else if(hash==='#both'){paint(tenMinutes());runJoint(5,true)}
    else if(hash==='#last'){paint(tenMinutes());showFifth()}
    else if(hash==='#margin'){paint(tenMinutes(),'best');modal('One piece short',marginView(view))}
    else if(hash==='#buffer'){paint(tenMinutes(),'best');delayBox(5)}
    else paint(tenMinutes(),hash==='#reordered'?'best':'list')
  }catch{
    paint(tenMinutes())
    warn('This link is incomplete. Showing the unmodified Bengaluru example.')
  }
}
function examples(){
  modal('Choose a sample day',`<p>Simulations in real settings. A new plan replaces this view. Practice shifts open in a new tab.</p>
  <div class="example-grid"><div><h3>Plan a pickup</h3>
  ${button('sets','<span><b>Bengaluru · The ten-minute pause</b><br>Can waiting beat a busy station?</span>'+icon('arrow'),'pick')}
  ${button('classic','<span><b>Bengaluru · One missing tumbler</b><br>Reorder the crates, then hold one piece in T3.</span>'+icon('arrow'),'pick')}
  ${button('cups','<span><b>Carterton · School festival</b><br>Two sizes of cup. Smoothies need large ones.</span>'+icon('arrow'),'pick')}
  </div><div><h3>Practise at the desk</h3>
  ${button('one-check','<span><b>One Check Left</b><br>Which record is worth five minutes?</span>'+icon('arrow'),'pick')}
  ${button('register','<span><b>Import a register</b><br>Paste cells or open CSV.</span>'+icon('arrow'),'pick')}
  ${button('scan','<span><b>Scan My Shift</b><br>Review a sheet before planning.</span>'+icon('arrow'),'pick')}
  ${button('five','<span><b>Five-minute buffer</b><br>Protect the next pickup with the fewest swaps.</span>'+icon('arrow'),'pick')}
  ${button('room','<span><b>Seven minutes to spare</b><br>Two orders for 187 people. Which one leaves a margin?</span>'+icon('arrow'),'pick')}
  ${button('takeover','<span><b>Shift Takeover</b><br>The slip says 60 tumblers. You count 59. Can you keep the booking?</span>'+icon('arrow'),'pick')}
  ${button('drill','<span><b>After handover</b><br>The school has left. The driver is late. Which pickup can move?</span>'+icon('arrow'),'pick')}
  ${button('swap','<span><b>No spares</b><br>239 tumblers for 240 people. Can you keep the pickup?</span>'+icon('arrow'),'pick')}
  ${button('spares','<span><b>Spare plates</b><br>Can plates cover a tumbler shortage?</span>'+icon('arrow'),'pick')}
  ${button('last','<span><b>One check left</b><br>Will you check plates or tumblers?</span>'+icon('arrow'),'pick')}
  </div></div>
  <h3>Check published figures</h3>
  ${button('glasses','<span><b>Gurugram · Three groups</b><br>100 steel glasses. Who gets the last ten?</span>'+icon('arrow'),'pick')}
  ${button('shelf','<span><b>Yelahanka · No returns today</b><br>Two reported loan sizes. What if they overlap?</span>'+icon('arrow'),'pick')}
  ${button('manly','<span><b>Manly · Sunday lunch</b><br>Which plates came back in time for the festival?</span>'+icon('arrow'),'pick')}
  <div class="actions">${button('method','Sources & method','textbutton')}${button('replay','Replay a test shift','textbutton')}${button('fresh','Use my own counts','outline')}</div>`,true)
}
function shiftTo(time,focus='decision'){
  previous=saveView(view)
  paint(arriving(current,view.group,time),'best',focus,view.group)
}
function delayBox(minutes){
  modal('Allow for a delay',delayPanel(view,minutes))
}
function compare(){
  const {counts,examples,outcomes}=sweep
  const fmt=n=>n.toLocaleString('en-US')
  const metric=(label,n)=>'<div class="experiment"><b>'+label+'</b><strong>'+fmt(n)+'</strong></div>'
  modal('When does waiting help?',`<p>We varied shelf stock, request size, the confirmed booking, its time, the return time and check duration. These <b>${fmt(counts.cells)} simulated days</b> test the calculation. They cannot tell us how often this happens at a real bank.</p>
   <h3>Full loans possible now</h3>
   <p class="small">Each rule must also cover the original booking. Every case uses four plate crates, three tumbler crates and one station.</p>
   <div class="scores">${metric('All plates first',counts.listedYes)}${metric('Keep busy, check the scarcer item first',counts.balancedYes)}${metric('Search every distinct order',counts.searchYes)}</div>
   <p>The busy rule comes close. In <b>${counts.vsBalanced} cases</b>, leaving the station free for a return allowed the full loan. In ${fmt(counts.firmImpossible)} cases even the original booking could not be met.</p>
   <label class="picker">Replay a case where waiting won
   <select id="caseChoice">${examples.map(([stock,qty,booked,deadline,back,mins],i)=>`<option value="${i}">${i+1} · ${stock} ready, ${qty} asked, ${booked} due ${hh(deadline)}, back ${hh(back)}</option>`).join('')}</select></label>
   <p class="small">Loads the busy rule as the starting order. Choose Reorder the crates to see the alternative. This replaces your view.</p>
   <div class="actions">${button('case','Load this case '+icon('arrow'),'solid')}${button('close','Back','textbutton')}</div>
   <hr><h3>One tumbler missing</h3><p>For each of the ${fmt(outcomes.issued)} successful days we removed one tumbler when the first tumbler crate cleared. The original queue still worked in ${fmt(outcomes.same)} cases. Reordering the remaining crates alone saved another ${fmt(outcomes.saved)}. The other ${fmt(outcomes.help)} needed help.</p>
   ${button('swap','Try one of the '+fmt(outcomes.saved)+' shifts '+icon('arrow'),'outline')}
   <hr><h3>Can spare plates help?</h3>
   <p>In ${outcomes.multipleShort} short counts and ${outcomes.multipleLate} separate late starts, the desk found more than one way to keep the time with spare pieces. The smallest total may be the wrong type for the stock you have.</p>
   <div class="actions">${button('spares','Try two crates','outline')}${button('replay','Explore '+fmt(outcomes.issued*2)+' incidents '+icon('arrow'),'solid')}</div>`,true)
}
function runJoint(minutes,example,update=false){
  if(example&&!finalCheck)finalCheck=lastCheck()
  const p=example?finalCheck.p:current
  const group=example?p.jobs.flatMap((j,i)=>j.type==='b'?[i]:[]):view.group
  const trial=combinedRisk(p,group,minutes)
  jointTrial={example,minutes}
  reserveTest=trial.audit
  const html=combinedView(trial,example)
  if(!update){modal('Late and one piece short',html);return}
  const top=popup.scrollTop
  popup.querySelector('.inside').innerHTML=html
  popup.scrollTop=top
  popup.querySelector('[data-do="riskMinutes-'+minutes+'"]').focus({preventScroll:true})
  say(popup.querySelector('.budget').innerText)
}
function showFifth(loss='b',choice='',focus=''){
  finalCheck=lastCheck(loss,choice)
  if(!focus){modal('One check left',fifthView(finalCheck));return}
  const y=popup.scrollTop
  popup.querySelector('.inside').innerHTML=fifthView(finalCheck)
  popup.scrollTop=y
  popup.querySelector('[data-do="'+focus+'"]').focus({preventScroll:true})
  const result=popup.querySelector('.reserve-result')
  if(focus.startsWith('fifth-')&&result.getBoundingClientRect().bottom>popup.getBoundingClientRect().bottom)
    result.scrollIntoView({block:'nearest'})
  say('Before the last check, '+finalCheck.stock.a+' plates and '+finalCheck.stock.b+' tumblers. '+result.textContent)
}
function showNotice(line){
  const result=compareNotice(line)
  modal('One missing tumbler',noticeView(result,sweep.outcomes),true)
}
function replayPicker(afterLine=0){
  modal('Replay a test shift',`<p>The first group has left. Pick an interruption at the first tumbler crate. The desk will recalculate the remaining work.</p>
    <div class="fields">
      <label>Interruption<select id="incident"><option value="short1">One tumbler missing</option><option value="late5">Start five minutes late</option></select></label>
      <label>Outcome filter<select id="outcome"></select></label>
    </div>
    <div class="line-select">
      ${button('prevLine','←','outline','aria-label="Previous case"')}
      <select id="gridLine" aria-label="Grid line"></select>
      ${button('nextLine','→','outline','aria-label="Next case"')}
    </div>
    <div id="briefing" aria-live="polite"></div>
    <div class="actions">${button('trial','Open practice shift '+icon('arrow'),'solid')}${button('timingLine','What if we knew earlier?','textbutton','id="noticeButton"')}${button('compare','See comparison','textbutton')}</div>
    <p class="small trialNote">Opens a new tab. Each simulation matches a line in grid.csv, counting the header as line 1.</p>`)
  fillGroups()
  if(afterLine){
    $('outcome').value='dD'
    fillLines()
    if(matchingLines(sweep.incidents.short1,'dD').includes(afterLine)){
      $('gridLine').value=String(afterLine)
      stepLine(1)
    }
  }
}
function fillGroups(){
  const series=sweep.incidents[$('incident').value]
  const last=$('outcome').value
  $('outcome').innerHTML=resultGroups.map(([filter,title])=>{
    const n=matchingLines(series,filter).length
    return n?`<option value="${filter}"${last===filter?' selected':''}>${title} (${n.toLocaleString('en-US')})</option>`:''
  }).join('')
  fillLines()
}
function fillLines(){
  const lines=matchingLines(sweep.incidents[$('incident').value],$('outcome').value)
  const last=Number($('gridLine').value)||5403
  $('gridLine').innerHTML=lines.map((n,i)=>`<option value="${n}"${n===last?' selected':''}>Line ${n} · ${i+1} of ${lines.length}</option>`).join('')
  describeLine()
}
function describeLine(){
  $('noticeButton').hidden=$('incident').value!=='short1'
  const [opening,qty,booked,deadline,back,mins]=gridValues(Number($('gridLine').value))
  const hint=$('outcome').value==='DS'?' Try 60 spare plates and no spare tumblers.':''
  $('briefing').innerHTML=`<div class="line-figures"><div>Ready at 14:00<b>${opening} sets</b></div><div>Already out<b>${qty} sets</b></div><div>Due at ${hh(deadline)}<b>${booked} sets</b></div></div>
    <p>Four plate crates arrived at 14:00. Three tumbler crates are due at ${hh(back)}. Each check takes ${mins} minutes.${hint}</p>`
}
function stepLine(delta){
  const s=$('gridLine')
  s.selectedIndex=(s.selectedIndex+delta+s.length)%s.length
  describeLine()
}
function download(name,data,type){
  const u=URL.createObjectURL(new Blob([data],{type}))
  const a=document.createElement('a')
  a.href=u;a.download=name
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(u),60000)
}
function openDesk(save,run=view){
  if(!run.token)return
  const html=deskShell.replace('__SEED__',run.token)
  if(save){download('Second-Sitting-Desk.html',html,'text/html;charset=utf-8');return}
  let url=deskLink(run)
  if(!url){
    url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}))
    setTimeout(()=>URL.revokeObjectURL(url),120000)
  }
  window.open(url,'_blank','noopener,noreferrer')
}
function updateEditor(id,n){
  const form=$('editForm')
  const pos=popup.scrollTop
  const x=readAll(form,draft)
  if(id==='delOrder')x.orders.splice(n,1)
  if(id==='delJob')x.jobs.splice(n,1)
  if(id==='addOrder')x.orders.push({time:Math.min(1439,Math.max(...x.orders.map(o=>o.time),x.now)+30),a:0,b:1})
  if(id==='addJob')x.jobs.push({type:'a',at:x.now,qty:60,held:0,mins:15})
  draft=validatePlan(x)
  modal('Edit numbers',editView(draft),true)
  popup.scrollTop=pos
  if(id==='addOrder')$('editForm').elements.namedItem('time'+(x.orders.length-1)).focus()
  if(id==='addJob')$('editForm').elements.namedItem('type'+(x.jobs.length-1)).focus()
}
async function handle(command){
  const [id,n]=command.split('-'),p=current
  switch(id){
    case 'home':start('sets');break
    case 'reset':if(isExample(p))apply(p,'list','decision');else examples();break
    case 'undoEdit':{
      if(previous){
        const old=previous
        previous=null
        apply(old.p,old.mode,'decision',old.group)
      }
      break
    }
    case 'close':popup.close();break
    case 'samples':examples();break
    case 'compare':compare();break
    case 'replay':replayPicker();break
    case 'timing':showNotice(5403);break
    case 'both':runJoint(5,true);break
    case 'joint':runJoint(Number(n),false);break
    case 'riskMinutes':runJoint(Number(n),jointTrial.example,true);break
    case 'bufferReturn':delayBox(jointTrial.minutes);break
    case 'last':showFifth();break
    case 'fifth':showFifth(finalCheck.loss,n,command);break
    case 'loss':showFifth(n,finalCheck.choice,command);break
    case 'backFifth':showFifth(finalCheck.loss,finalCheck.choice);break
    case 'auditFifth':case 'protectOrder':
      reserveTest=id==='auditFifth'?finalCheck.report:reserveReport(p,view.qty)
      modal('One piece short',reserveView(reserveTest,id==='auditFifth'))
      break
    case 'reserveSlip':
      activeSlip={token:reserveTest.token}
      if(activeSlip.token)modal('Desk slip',deskContent(activeSlip),true)
      break
    case 'timingLine':showNotice(Number($('gridLine').value));break
    case 'tryTiming':replayPicker(Number(n));break
    case 'noticePlan':{
      const {flagged}=compareNotice(Number(n))
      previous=saveView(view)
      apply(flagged,'best')
      break
    }
    case 'noticeDesk':openDesk(false,{token:'trial.'+n+'.short1'});break
    case 'prevLine':stepLine(-1);break
    case 'nextLine':stepLine(1);break
    case 'trial':openDesk(false,{token:'trial.'+$('gridLine').value+'.'+$('incident').value});break
    case 'buffer':delayBox(p.jobs[view.group[0]].at<=1434?5:1);break
    case 'lag':{
      const keepTop=popup.scrollTop
      $('contents').querySelector('.inside').innerHTML=delayPanel(view,Number(n))
      popup.scrollTop=keepTop
      popup.querySelector('[data-do="'+command+'"]').focus({preventScroll:true})
      say(popup.querySelector('.budget').innerText)
      break
    }
    case 'allow':popup.close();shiftTo(p.jobs[view.group[0]].at+Number(n));break
    case 'case':previous=saveView(view);apply(gridPlan(sweep.examples[Number($('caseChoice').value)]),'list','');scrollTo(0,0);break
    case 'sets':case 'classic':case 'cups':case 'shelf':start(id);break
    case 'glasses':case 'fourth':case 'manly':start(id);break
    case 'list':case 'best':case 'later':apply(p,id);break
    case 'stress':case 'restore':
      if(view.limit?.status==='limited'&&Number.isInteger(view.limit.time)&&view.group.length)
        shiftTo(view.limit.time+Number(id==='stress'))
      break
    case 'sooner':case 'later1':shiftTo(p.jobs[view.group[0]].at+(id==='sooner'?-1:1),id);break
    case 'audit':modal('Stock ledger',auditContent(view),true);break
    case 'method':modal('How Second Sitting works',methodView(),true);break
    case 'share':
      modal('Share this plan',shareView(view))
      $('publicLink').value=plannerLink(view)
      break
    case 'copy':
      try{await navigator.clipboard.writeText($('publicLink').value);popup.close();toast('Plan link copied')}
      catch{$('publicLink').select();warn('Copy the selected link using your browser.')}
      break
    case 'import':$('file').click();break
    case 'export':download('Second-Sitting.json',JSON.stringify(saveView(view),null,2)+'\n','application/json');break
    case 'csv':download(view.full?'Projected-stock.csv':'Rejected-scenario.csv',csvFor(view),'text/csv;charset=utf-8');break
    case 'offerCsv':if(view.token)download('Desk-offer.csv',offerCsv(view),'text/csv;charset=utf-8');break
    case 'five':openDesk(false,{token:'five'});break
    case 'one-check':oneDesk(modal,null,0,issueSlip);break
    case 'register':registerShift();break
    case 'scan':scanShift();break
    case 'room':openDesk(false,{token:'room'});break
    case 'takeover':openDesk(false,{token:'takeover'});break
    case 'drill':openDesk(false,{token:'drill'});break
    case 'swap':openDesk(false,{token:'swap'});break
    case 'spares':openDesk(false,{token:'spares'});break
    case 'margin':modal('One piece short',marginView(view));break
    case 'marginDesk':case 'desk':
      activeSlip=id==='marginDesk'?{token:pieceMargin(p,view.plan.ids).token}:view
      if(activeSlip.token)modal('Desk slip',deskContent(activeSlip),true)
      break
    case 'openDesk':openDesk(false,activeSlip);break
    case 'saveDesk':openDesk(true,activeSlip);break
    case 'edit':draft=p;modal('Edit numbers',editView(p),true);break
    case 'fresh':modal('Start a new plan',quickView(p.kind),true);break
    case 'pack':case 'reserve':case 'dropBatch':case 'dropPickup':changeQuick($('quickForm'),id,n);break
    case 'clearJobs':{
      const x=readAll($('editForm'),draft,true)
      draft=validatePlan(x)
      modal('Edit numbers',editView(draft),true)
      break
    }
    case 'addOrder':case 'addJob':case 'delJob':case 'delOrder':updateEditor(id,Number(n));break
    case 'job':modal('Crate '+tag(p,Number(n))+' · '+kinds[p.kind][p.jobs[n].type],jobView(p,Number(n),view.plan.ids));break
    case 'hold':case 'release':{
      const f=$('jobForm'),i=f.dataset.job
      const input=f.elements.namedItem('h'+i)
      input.value=id==='release'?0:Math.min(Number(f.elements.namedItem('n'+i).value),Number(input.value)+1)
      input.focus()
      break
    }
  }
}
document.addEventListener('click',e=>{
  const target=e.target.closest('button[data-do]')
  if(target&&!target.disabled)handle(target.dataset.do).catch(e=>warn(e.message))
})
document.addEventListener('input',e=>{
  const f=e.target.form
  if(f?.id!=='quickForm')return
  f.querySelector('.problem').hidden=true
  if(e.target.name==='now'||e.target.closest('[data-pack]'))quickTotal(f)
})
// Act only on an explicit paste of a matching register outside editors.
// Do not read the clipboard at startup, store its contents or replace the active plan.
document.addEventListener('paste',event=>{
  if(popup.open||event.defaultPrevented||event.target.isContentEditable||event.target.closest?.('input,textarea,select'))return
  const cells=event.clipboardData?.getData('text/plain')
  if(!cells)return
  try{readRegister(cells)}catch{return}
  event.preventDefault()
  registerShift()
  $('regPaste').value=cells
  $('regCheck').click()
})
document.addEventListener('submit',e=>{
  e.preventDefault()
  const f=e.target
  if(f.id==='scanReview')return
  try{
    const quick=f.id==='quickForm'
    const plan=quick?readQuick(f):f.id==='editForm'?validatePlan(readAll(f,draft)):readSingle(f,current,view.plan.ids)
    previous=saveView(view)
    apply(plan,quick&&plan.jobs.length?'best':'list')
  }catch(err){warn(err.message)}
})
document.addEventListener('change',async e=>{
  if(e.target.id==='incident'){fillGroups();return}
  if(e.target.id==='outcome'){fillLines();return}
  if(e.target.id==='gridLine'){describeLine();return}
  if(e.target.id!=='file'||!e.target.files?.length)return
  const file=e.target.files[0]
  e.target.value=''
  if(file.size>20000){warn('Please open a plan below 20 kB.');return}
  try{
    const saved=readView(JSON.parse(await file.text()))
    previous=saveView(view)
    apply(saved.p,saved.mode,'decision',saved.group)
  }catch{warn('This plan could not be opened. Check the file format and counts. Your current plan is unchanged.')}
})
document.querySelectorAll('[data-icon]').forEach(x=>x.innerHTML=icon(x.dataset.icon))
// The URL fragment stores the plan. Jump without replacing it.
document.querySelector('.skip').addEventListener('click',event=>{
  event.preventDefault()
  $('decision')?.focus()
})
addEventListener('hashchange',fromURL)
fromURL()
