const api='https://wjhjgcbogqwspksc6opmhkgfim0lysne.lambda-url.eu-north-1.on.aws/team'
const $=id=>document.getElementById(id)
const plans=[[120,180,930,890,20],[120,210,930,855,10],[120,180,930,855,10]]
const hh=m=>Math.floor(m/60)+':'+String(m%60).padStart(2,'0')
const names=['A','B']
const clone=x=>JSON.parse(JSON.stringify(x))
let incoming=null,requestSize=0,unfiled=0
const drill=['#call','#refusal','#busy'].includes(location.hash)
const prefix=s=>s.events.find(e=>e[2]===15)?.[4]||0
const fixed=s=>s.events.some(e=>e[2]===14)
const canLog=s=>!prefix(s)&&s.plan[4]===20&&s.plan[2]>=900&&s.plan[3]>=890&&!s.events.some(e=>[12,13,14].includes(e[2]))
const finish=(p,k,n)=>Math.max(840+(Math.max(n,k)+k)*p[4],p[3]+k*p[4])
const possible=(p,n)=>[3,2,1].find(k=>finish(p,k,n)<=p[2])||0
let key='',state,local=false,busy=false,pending,latest=[0,0],edits={},last=[null,null],views=[0,0]
const room=location.hash.match(/^#shift=([a-f0-9]{32})$/)?.[1]
const num=(id,label,v,min,max)=>'<label>'+label+'<input id="'+id+'" type="number" step="1" min="'+min+'" max="'+max+'" required value="'+v+'"></label>'
const button=(txt,act,i,cls='')=>'<button class="'+cls+'" data-act="'+act+'" data-i="'+i+'">'+txt+'</button>'
const msg=(s,bad=false)=>{$('message').textContent=s;$('message').className=bad?'warn':''}
const controls=()=>document.querySelectorAll('button,select,input')
function lock(v){busy=v;controls().forEach(b=>b.disabled=v)}
function blank(plan,n=0){
  const [stock,firm,due,at,d]=plan
  const pairs=possible(plan,n)
  const available=Math.max(0,Math.min(stock,stock+pairs*60-firm))
  const order=[]
  let t=840
  for(let i=0;i<Math.max(n,pairs)+pairs;i++){
    const cup=Number(i>=Math.max(n,pairs))
    if(cup)t=Math.max(t,at)
    order.push([cup,t,t+d]);t+=d
  }
  return {plan,rev:0,available,held:[0,0],desks:[[0,0,0,0,0,0],[0,0,0,0,0,0]],events:[],order}
}
function exposure(s){
  const [stock,firm,due,arrival,d]=s.plan
  const need=Math.max(0,firm+sumLocked(s)-stock),pairs=Math.ceil(need/60)
  const ready=possible(s.plan,prefix(s))
  const earliest=finish(s.plan,pairs,prefix(s))
  const shortage=Math.max(0,need-60*ready)
  return {shortage,remedy:shortage&&pairs<=3&&earliest<=1020?earliest:null}
}
function sumLocked(s){return s.desks.reduce((n,row)=>n+row[0],s.held[0]+s.held[1])}
function forecast(){
  const target=$('forecast')
  if(!target)return
  const [stock,firm,due,eta]=state.plan
  const {shortage,remedy}=exposure(state)
  const out=state.desks[0][3]+state.desks[1][3]
  const agreed=state.events.findLast(e=>e[2]===13)
  target.hidden=false
  target.className=shortage?'danger':''
  const retry=unfiled>eta
  const edit=eta<960?'<div class="row"><label>New arrival<input id="eta" type="time" min="'+hh(eta+1)+'" max="16:00" step="60" required value="'+hh(retry?unfiled:eta+1)+'"></label>'+button(retry?'Save reviewed delay':'Report delay',12,0)+'</div>':''
  const locked=fixed(state)
  const station=prefix(state)?'<p><b>'+prefix(state)+' plate crates committed · Station occupied through '+hh(840+20*prefix(state))+'</b></p>':
    canLog(state)?'<details class="station"><summary>Already checking plates? Record work in progress</summary><p>Keep consecutive 20-minute inspections from 14:00. This cannot be undone. Record before reporting a delay.</p><div class="row">'+button('Two plate crates · Wait at 14:40',15,0)+button('Third crate started · Busy to 15:00',15,1)+'</div></details>':''
  const next=locked?'':remedy?'<p>Ask the group booked for '+hh(due)+' if they can collect at <b>'+hh(remedy)+'</b>. This changes their time for both desks.</p><div class="row">'+button('Group agreed to '+hh(remedy),13,0,'sun')+'</div>':'<p>No later time fits by 17:00. Stop and arrange cover outside the desk.</p>'
  const cancellable=state.desks.reduce((n,[reserved,,,issued])=>n+(issued?0:reserved),0)
  const gap=Math.max(0,shortage-cancellable)
  const fallback=(locked?'<p><b>Group declined · Keep '+hh(due)+'.</b> ':'<div class="row">'+button('Group declined · Keep '+hh(due),14,0)+'</div><p class="fine">Record their actual answer. A refusal locks this time for the rest of the shift.</p><p>')+
    (cancellable?'With the school’s agreement, use <b>Reduce or cancel</b> below. Verify '+Math.min(shortage,cancellable)+' complete sets back on the shelf. Only free pairs you actually count. ':'No uncollected reservations to cancel. ')+
    (gap?(cancellable?'Even after that, '+sets(gap)+' still needed. ':'')+'Arrange cover outside the desk.':'Check that both desks show coverage before any pickup.')+'</p>'
  target.innerHTML=(retry?'<strong class="warn">Unsaved driver report · '+hh(unfiled)+'. Check the receipt and save the delay before continuing.</strong>':'')+'<div><b class="eyebrow">Driver · '+hh(eta)+' arrival</b>'+
   (shortage?'<h3>'+(locked?hh(due)+' fixed · Find '+sets(shortage):'Hold both desks · '+shortage+' short at '+hh(due))+'</h3><p>Only '+(firm-shortage)+' of '+firm+' sets covered. '+(out?out+' already out. Do not recall or count them again. ':'')+'No new pickup or reservation until covered.</p>'+next+fallback:
    '<h3>'+firm+' covered by '+hh(due)+'</h3><p>'+(locked?'Group declined any change. ':agreed?'Revised pickup agreed. ':'')+(out?out+' collected. ':'')+'Report a later arrival before handing out stock.</p>')+station+'</div>'+edit
  if(drill&&prefix(state)&&local){
    const wasBusy=prefix(state)===3
    const pairs=Math.ceil(Math.max(0,firm+sumLocked(state)-stock)/60)
    const earlier=finish(state.plan,pairs,2),later=finish(state.plan,pairs,3)
    const impact=eta>890&&pairs===2&&earlier<later?'<p><b>'+ (later-earlier)+' minutes between plans</b> · Waiting finishes at '+hh(earlier)+'. Starting a third finishes at '+hh(later)+'.</p>':''
    target.insertAdjacentHTML('beforeend','<div class="compare">'+impact+'<a target="_blank" rel="noopener" href="?replay#'+(wasBusy?'call':'busy')+'">'+(wasBusy?'What if you waited at 14:40?':'What if you started the third crate?')+' ↗</a></div>')
  }
  $('question').textContent=locked&&shortage?'Pickup paused. Keep the agreed time. Do not ask the group again.':shortage?'Pause collection. The later booking needs attention.':'One shelf. Two requests. The booking at '+hh(due)+' comes first.'
}
function practice(e){
  const [id,rev,op,i,a,b]=e
  const row=state.desks[i], [n,p,t,out,r,s]=row
  let status='ok'
  if(!op)status='read'
  else if(state.events.some(x=>x[0]===id))status=state.events.some(x=>x.join()===e.join())?'repeat':'id_conflict'
  else if(state.rev!==rev)status='stale'
  else if(state.rev>=64)status='full'
  else if((op===1||op===3)&&exposure(state).shortage)status='risk'
  else if(op===14){
    if(fixed(state)||!exposure(state).shortage||a!==state.plan[2]||b!==1)status='invalid'
  }else if(op===15){
    if(!canLog(state)||![2,3].includes(a)||b!==1)status='invalid'
    else state.order=blank(state.plan,a).order
  }else if(op===12||op===13){
    if(op===12&&(a<=state.plan[3]||a>960||b)||op===13&&(fixed(state)||a!==exposure(state).remedy||b!==1))status='invalid'
    else{
      state.plan[op===12?3:2]=a
      const x=blank(state.plan,prefix(state))
      state.order=x.order
      state.available=Math.max(0,x.available-sumLocked(state))
    }
  }
  else if(op===1){
    if(a>state.available)status='hold'
    else if(n||!a||b)status='invalid'
    else {row[0]=a;state.available-=a}
  }else if(op===2&&n&&!out&&Math.max(a,b)<=n){row[1]=a;row[2]=b}
  else if(op===3&&n&&!out){if(p===n&&t===n)row[3]=n;else status='short'}
  else if(op===4&&out&&a>=r&&b>=s&&Math.max(a,b)<=out){row[4]=a;row[5]=b}
  else if(op===8&&!out&&a<n&&a<=Math.min(p,t)&&b<=n-a){
    state.held[i]+=n-a-b;row[0]=row[1]=row[2]=a;state.available+=b
  }else if(op===9&&!b&&a>0&&a<=state.held[i]){
    state.held[i]-=a;state.available+=a
  }else status='invalid'
  if(status==='ok'){
    state.rev++;state.events.push(e)
    state.available=Math.max(0,blank(state.plan,prefix(state)).available-sumLocked(state))
  }
  return {...clone(state),status}
}
function check(id){
  const x=$(id)
  if(!x.reportValidity())throw Error('Check the highlighted whole number.')
  return x.valueAsNumber
}
function plan(){
  if($('shift').value==='4'&&incoming)return incoming.slice(0,5)
  if(+$('shift').value!==3)return plans[+$('shift').value]
  return [check('shelf'),check('firm'),check('due'),check('arrival'),check('mins')]
}
const sets=n=>n+(n===1?' set':' sets')
function facts(s){
  const [stock,firm,due,arrival,d]=s.plan
  const held=s.held[0]+s.held[1]
  const total=s.desks.reduce((n,x)=>n+x[0],held)
  const count=Math.min(s.order.filter(x=>x[0]).length,s.order.filter(x=>!x[0]).length)*60
  const ready=stock-total+count
  $('book').innerHTML='<div>Opening stock<b>'+stock+' sets</b></div><div>Promised by '+hh(due)+'<b>'+firm+' sets</b></div><div>Still free to allocate<b>'+sets(s.available)+'</b></div><details><summary>Why? '+(stock-total)+' unallocated + '+count+' from returns = '+ready+' by '+hh(due)+'</summary><p>'+(total-held)+' reserved or out · '+held+' on hold for a physical check. Tumblers arrive at '+hh(arrival)+'. One check takes '+d+' min. Each completed crate adds 60 pieces. Stock stays provisional until inspection.</p><p>'+s.order.map(([k,a,b])=>(k?'Tumblers':'Plates')+' '+hh(a)+'–'+hh(b)).join(' · ')+'</p></details>'
}
function label(n,a,b){
  const text=(x,k)=>x>0?x+' '+k+(x===1?'':'s'):''
  return [text(n-a,'plate'),text(n-b,'tumbler')].filter(Boolean).join(' and ')
}
function adjustment(i,n,p,t){
  const max=Math.min(n-1,p,t),keep=p===n&&t===n?0:max
  const review=fixed(state)&&exposure(state).shortage>0
  return '<details class="change"'+(review?' open':'')+'><summary>Reduce or cancel</summary>'+
    '<p>Agree the change with the school. Keep only complete sets. Enter 0 to cancel.</p>'+
    '<div class="row">'+num('keep'+i,'Keep for pickup',keep,0,max)+num('free'+i,'Verified on shelf',0,0,n-keep)+'</div>'+
    '<p class="fine">Only count complete spare sets physically back on the shelf. Leave missing pieces on hold.</p>'+
    '<p class="balance" id="balance'+i+'"></p>'+button('Review change',8,i,'bold')+'</details>'
}
function balance(i){
  if(!$('keep'+i))return
  const n=state.desks[i][0],a=$('keep'+i).valueAsNumber,b=$('free'+i).valueAsNumber
  $('free'+i).max=String(Math.max(0,n-a))
  const valid=$('keep'+i).checkValidity()&&$('free'+i).checkValidity()
  $('balance'+i).textContent=valid?(a?'Keep '+a:'Cancel')+' · Free '+b+' · Hold '+(n-a-b):'Check both quantities.'
  const submit=$('balance'+i).nextElementSibling
  submit.textContent=valid?(a?'Confirm reduction to '+a:'Confirm cancellation'):'Check counts'
}
function panel(i){
  const [n,p,t,out,r,s]=state.desks[i]
  const old=views[i]!==state.rev
  const unsaved=['p','t'].some(k=>edits[k+i]!==undefined)
  const fields=(op,a,b)=>'<div class="row">'+num('p'+i,'Plates',edits['p'+i]??a,op===4?r:0,n)+num('t'+i,'Tumblers',edits['t'+i]??b,op===4?s:0,n)+button(op===2?'Check packing':'Record return',op,i,'bold')+'</div>'
  let body=''
  const blocked=exposure(state).shortage>0||unfiled>state.plan[3]
  if(!n&&blocked)body='<p class="warn">Hold · Booking at risk. No new reservations.</p>'
  else if(!n){
    const left=old?latest[i]:state.available
    body='<p class="num">'+(left?left+(old?' in earlier preview':' available'):'Hold this request')+'</p>'
    if(old)body+='<p class="warn">Earlier preview. Check this request against the latest shift.</p>'
    if(left)body+='<div class="row">'+num('q'+i,'Sets requested',edits['q'+i]??Math.min(!i&&requestSize&&!state.rev?requestSize:60,left),1,240)+button(old?'Check and reserve':'Reserve sets',1,i,'bold')+'</div>'
    else if(old&&state.available)body+='<p>Stock changed. Refresh both desks before offering it.</p>'
    else body+='<p>Keep the remaining stock for '+hh(state.plan[2])+'. No new sets can leave.</p>'
  }else if(!out){
    const saved=state.events.findLast(e=>e[3]===i&&[1,2,8].includes(e[2]))?.[2]!==1
    body='<p class="num">'+n+' reserved</p><p>Count each piece before the school leaves.</p>'
    if(blocked)body+='<p class="warn">Pickup paused · resolve the driver delay above.</p>'
    if(saved&&!blocked)body+=p===n&&t===n?'<p class="good">All '+sets(n)+' packed. Ready for pickup.</p>':'<p class="warn">Hold · '+Math.min(p,t)+' complete. Find '+label(n,p,t)+'.</p>'
    body+=fields(2,saved?p:'',saved?t:'')
    if(!unsaved)body+=adjustment(i,n,p,t)
    if(!blocked&&!unsaved&&p===n&&t===n)body+='<div class="row">'+button('Confirm pickup · '+sets(n),3,i,'sun')+'</div>'
  }else{
    body='<p class="num">'+sets(out)+' out</p>'
    if(r===n&&s===n)body='<p class="num">All '+out+' returned</p><p class="good">Nothing owed. Keep these pieces separate for inspection.</p>'
    else body+='<p class="warn">Outstanding · '+label(n,r,s)+'</p><p>Enter total returns so far, including previous bags.</p>'+fields(4,r,s)
  }
  if(state.held[i])body+='<section class="held"><strong>'+state.held[i]+' on hold</strong><p>Found complete sets? Count them on the shelf. Exclude unchecked returns.</p><div class="row">'+num('found'+i,'Verified pairs','',1,state.held[i])+button('Release checked pairs',9,i,'bold')+'</div></section>'
  return '<article class="panel"><h2>Desk '+names[i]+'</h2>'+body+(last[i]?'<div class="row">'+button('Retry last receipt',10,i)+'</div>':'')+'<small>Revision '+views[i]+' · '+(out?'Pickup recorded':n?'Stock allocated':'Preview only')+'</small></article>'
}
function handover(s){
  const box=$('takeover'),other=$('another')
  const [stock,firm,due,eta]=s.plan
  const {shortage}=exposure(s)
  const fixedTime=fixed(s),risk=shortage>0||unfiled>eta
  const rows=s.desks.map(([n,p,t,out,r,b],i)=>{
    const event=s.events.findLast(e=>e[3]===i&&(e[2]===1||e[2]===8))
    if(!event)return ''
    const label='School at Desk '+names[i]
    const before=s.events.slice(0,event[1]).findLast(e=>e[3]===i&&(e[2]===1||e[2]===8))
    const note=out?'Collected '+sets(out)+(r===out&&b===out?' · Returned for inspection':' · Record returns separately'):
      !n?'Cancelled '+sets(before?.[4]||0)+' · Nothing collected':
      sets(n)+(p===n&&t===n?' packed':' reserved')+' · Awaiting pickup'
    return '<li><b>'+label+'</b><span>'+note+'</span></li>'
  }).join('')
  box.hidden=!rows
  if(!rows)return
  if(!drill&&other.hidden){
    other.append($('setupShift'))
    other.hidden=false
  }
  document.body.classList.add('inShift')
  box.className=risk?'pause':''
  const title=unfiled>eta?'Stop · Unsaved arrival '+hh(unfiled):
    shortage?'Pickup paused · '+sets(shortage)+' short':firm+' sets covered by '+hh(due)
  const decision=fixedTime?'Time fixed · Do not ask again':s.events.some(e=>e[2]===13)?'New time agreed':'Promised collection'
  const available=s.desks.reduce((total,row)=>total+(row[3]?0:row[0]),0)
  const help=shortage&&fixedTime?(available?'Confirm any cancellation and count pairs back first. ':'')+
    (shortage>available?'Arrange outside cover for '+sets(shortage-available)+ (available?' even if all are verified.':'.'):''):''
  box.innerHTML='<small>'+decision+' · '+firm+' at '+hh(due)+'</small><h2>'+title+'</h2><ul>'+rows+'</ul>'+
    (help?'<p>'+help+'</p>':'')+'<p class="fine">Driver '+hh(eta)+' · Verify returned pieces before release.</p>'
}
function draw(){
  handover(state)
  facts(state)
  forecast()
  $('controls').hidden=false
  $('mode').textContent=(local?'Local practice · This tab only':'Shared on AWS · 24 hours')+' · Revision '+state.rev
  $('open').hidden=$('copy').hidden=local
  $('open').href=location.href
  $('desks').innerHTML=panel(0)+panel(1)
  balance(0);balance(1)
  const prior=[0,0]
  const list=state.events.map(([,v,op,i,a,b],j)=>{
    const what=['','Reserved '+sets(a),'Packed '+a+' plates and '+b+' tumblers','Pickup confirmed','Returned so far · '+a+' plates and '+b+' tumblers','Opening count updated to '+a,'Booking moved to '+hh(a),'Offline',
      (a?'Reduced '+prior[i]+' to '+a:'Cancelled '+prior[i])+' · '+b+' verified and freed · '+(prior[i]-a-b)+' put on hold',
      'Verified and released '+a+' from hold','','','Driver delayed to '+hh(a),'Group agreed to collect at '+hh(a),'Group declined · Keep '+hh(a),a+' plate crates committed through '+hh(840+20*a)]
    if(op===1||op===8)prior[i]=a
    return '<li>'+(op>=12?'Shift':'School at Desk '+names[i])+' · '+what[op]+'</li>'
  }).join('')
  $('receipt').innerHTML=(fixed(state)?'<h3>'+hh(state.plan[2])+' fixed · '+(exposure(state).shortage?'Find '+sets(exposure(state).shortage)+' · Pickup paused':'Booking covered')+'</h3>':'')+'<h3 class="log">Shift receipt</h3><p>Reservations, corrected counts, collections and returns stay on one receipt.</p>'+(list?'<ol>'+list+'</ol>':'<p>No pieces have moved.</p>')
}
async function request(payload){
  const r=await fetch(api,{method:'POST',headers:{'content-type':'application/json','x-shift-consent':'team'},body:JSON.stringify(payload),signal:AbortSignal.timeout(15000)})
  if(!r.ok)throw Error(r.status===429?'AWS demo limit reached. Hourly limits reset at '+new Date((Math.floor(Date.now()/3600000)+1)*3600000).toISOString().slice(11,16)+' UTC. The total demo cap may also be exhausted.':'No confirmation from AWS.')
  const x=await r.json()
  if(x.status==='expired')throw Error('This link is expired or unavailable.')
  if(!Array.isArray(x.held)||x.shortage!==exposure(x).shortage||x.remedy!==exposure(x).remedy)throw Error('Refresh the shared service before continuing.')
  if(!Array.isArray(x.events))throw Error('No current receipt.')
  return x
}
function clearEdits(i){for(const k of ['q','p','t'])delete edits[k+i]}
async function start(useLocal,join=''){
  if(busy)return
  try{
    const p=plan()
    if(!join&&blank(p).available===0)throw Error('This plan has no spare capacity. Check the original booking in the planner first.')
    if((pending||state?.events.length)&&!confirm('Leave this shift and start a separate exercise? Save or print your receipt first.'))return
    lock(true)
    msg(useLocal?'Preparing the local exercise…':'Checking the shared record…')
    const result=useLocal?blank(p):await request(join?{room:join,event:[0,0,0,0,0,0]}:{plan:p})
    requestSize=!join&&$('shift').value==='4'?incoming[5]:0
    unfiled=0;local=useLocal;key=join||result.room||'';state=result;pending=null
    if(location.protocol!=='file:'&&!(drill&&useLocal&&views[0]===0&&location.hash))history.replaceState(null,'',location.pathname+(key?'#shift='+key:''))
    views=[state.rev,state.rev];latest=[state.available,state.available];edits={};last=[null,null]
    $('settings').hidden=true
    document.body.classList.remove('inShift');$('another').open=false
    if(!requestSize)$('shift').value=String(plans.findIndex(x=>x.join()===state.plan.join())<0?3:plans.findIndex(x=>x.join()===state.plan.join()))
    if($('shift').value==='3') ['shelf','firm','due','arrival','mins'].forEach((id,j)=>$(id).value=state.plan[j])
    $('question').textContent=requestSize?'From your planner · '+requestSize+' requested. Desk A starts with the smaller of the request and available stock.':'One shelf. Two requests. The booking at '+hh(state.plan[2])+' comes first.'
    draw()
    msg(state.rev?'Shift reopened. Check the receipt before continuing.':'Reserve at one desk. Then try the other desk’s earlier preview.')
  }catch(e){msg(e.message+' No new shift confirmed. Keep the current receipt.',true)}
  finally{lock(false)}
}
async function act(e){
  if(busy)return
  const [,rev,op,i]=e
  lock(true);pending=e
  try{
    const x=local?practice(e):await request({room:key,event:e})
    state=x;pending=null
    if(op===12&&x.status==='stale')unfiled=e[4]
    if(x.plan[3]>=unfiled)unfiled=0
    if(op===0||op>=12){views=[x.rev,x.rev];latest=[x.available,x.available];edits={}}
    else{
      views[i]=x.rev;latest[i]=x.available;clearEdits(i)
      if(x.status==='ok')last[i]=e
      if(x.status==='ok'&&[8,9].includes(op)){
        const j=1-i
        if(!x.desks[j][0]&&edits['q'+j]===undefined){views[j]=x.rev;latest[j]=x.available}
      }
      if(x.status==='stale'&&op===1&&x.available>0)edits['q'+i]=Math.min(e[4],x.available)
    }
    const replies={read:'Both desks refreshed. Recheck the counts before continuing.',
      repeat:'Same receipt. Nothing was counted twice.',stale:'Shift changed. Desk '+names[i]+' made no change. '+sets(x.available)+' still available. Review before continuing.',
      risk:'Pickup blocked. Resolve the booking at risk before continuing.',
      id_conflict:'Receipt mismatch. Nothing changed.',full:'Shift full. Keep this receipt and stop.',
      short:'Packing is short. Hold the pickup.',hold:'Hold. Only '+sets(x.available)+' available.',
      invalid:'The counts or step do not match the current receipt. No change.',
      ok:['','Stock reserved. The school has not collected yet.','Packing count saved. Check the balance below.','Pickup recorded once. Check returns separately.','Return totals saved. Keep them out of ready stock.',null,null,null,
        (e[4]?'Reduced to '+e[4]+'.':'Reservation cancelled.')+' '+e[5]+' freed. '+x.held[i]+' on hold at desk '+names[i]+'.',
        e[4]+' verified and released. '+x.available+' available for the next request.',null,null,
        'Driver update recorded. Review both desks before pickup.',
        'New pickup time agreed. Recheck the counts before collection.',
        'Refusal recorded. Keep the booking time. Check the remaining gap.',
        'Station time recorded. Only the remaining work can move.'][op]}
    if(x.status==='stale'&&op===12)replies.stale=!unfiled?'Another desk already reported this arrival or later. Review the current receipt.':'The shift changed first. Your delay was NOT saved. Check the latest pickup and report the delay again.'
    if(x.status==='stale'&&op===13)replies.stale='The shift changed. No agreement recorded. Check the proposed time again.'
    draw()
    msg(replies[x.status]||'Refresh and check the receipt.',!['ok','read','repeat'].includes(x.status))
  }catch(err){
    msg(err.message+' Stop. The outcome is unknown. Retry the identical request before continuing.',true)
    $('message').insertAdjacentHTML('beforeend',' '+button('Retry request',11,i))
  }finally{
    lock(false)
    if(pending)controls().forEach(b=>b.disabled=b.dataset.act!=='11')
  }
}
function describe(){
  if(pending)return
  if(state){$('settings').hidden=$('shift').value!=='3';msg('Choose Start or Practise to replace the current view. This shift has not changed.');return}
  $('settings').hidden=$('shift').value!=='3'
  if($('shift').value==='4'&&incoming){
    const [opening,firm,due,arrival,d,qty,cap,listed]=incoming
    $('question').textContent='From your planner · '+qty+' requested. '+firm+' due at '+hh(due)+'. No reservation yet.'
    facts(blank(plan()))
    msg('Six values carried over. '+(listed===cap?'Capacity checked.':'Reordering raises the limit from '+listed+' to '+cap+'. Review the order above.')+' Start a new shift to reserve.')
    return
  }
  $('question').textContent=['Two schools ask for 60 sets each. There are 120 on the shelf. Can both say yes?','If one school takes 60, can the other take 30?','Can both schools collect all 60 sets?','Try two requests against a single protected booking.'][+$('shift').value]
  facts(blank(plans[+$('shift').value]||plans[0]))
  msg('Start a shared shift to try both desks. Or rehearse locally without saving to AWS.')
}
$('settings').innerHTML='<div class="row">'+[['shelf','Ready sets',120,60,240],['firm','Promised',180,60,360],['due','Pickup minute',930,880,1020],['arrival','Return minute',890,840,960],['mins','Check minutes',20,5,30]].map(v=>num(...v)).join('')+'</div><p class="fine">Minutes after midnight. 14:00 = 840. The new totals apply when you start a shift.</p>'
$('new').onclick=()=>start(false)
$('solo').onclick=()=>start(true)
$('shift').onchange=describe
$('settings').oninput=()=>{if(!state&&Array.from($('settings').querySelectorAll('input')).every(x=>x.checkValidity()))facts(blank(plan()))}
$('desks').oninput=e=>{if(e.target.id){
  if(/^(keep|free)/.test(e.target.id)){balance(+e.target.id.slice(-1));return}
  if(e.target.id.startsWith('found'))return
  edits[e.target.id]=e.target.value
  if(e.target.id[0]!=='q'){
    const b=e.target.closest('article').querySelector('[data-act="3"]')
    if(b)b.hidden=true
    const box=e.target.closest('article').querySelector('.change')
    if(box)box.hidden=true
    msg('Unsaved counts. Check the packing or record the return to update this receipt.',true)
  }
}}
$('sync').onclick=()=>{if(pending)return;act([0,0,0,0,0,0])}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);msg('Link copied. Share only with the other desk.')}catch{msg('Copy the full address above, including the shift fragment.',true)}}
$('print').onclick=()=>window.print()
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]')
  if(!b||busy)return
  const op=+b.dataset.act,i=+b.dataset.i
  if(op===11){if(pending)act(pending);return}
  if(pending)return
  if(op===10){if(last[i])act(last[i]);return}
  try{
    let a=0,c=0
    if(unfiled&&op!==12)throw Error('Save the outstanding driver report first.')
    if(op>=12&&Object.keys(edits).length)throw Error('Check or discard unsaved entries with Refresh before changing the forecast.')
    if(op===12){
      const f=$('eta')
      if(!f.reportValidity())return
      a=f.valueAsNumber/60000
      if(unfiled&&a!==unfiled)throw Error('Review and save the original report for '+hh(unfiled)+' first.')
      if(!Number.isInteger(a)||a<=state.plan[3]||a>960)throw Error('Choose a later whole minute, up to 16:00.')
    }
    if(op===13){a=exposure(state).remedy;c=1}
    if(op===14){a=state.plan[2];c=1}
    if(op===15){a=i?3:2;c=1}
    if(op===1)a=check('q'+i)
    if(op===2||op===4){a=check('p'+i);c=check('t'+i)}
    if(op===8){a=check('keep'+i);c=check('free'+i)}
    if(op===9)a=check('found'+i)
    const rand=crypto.getRandomValues(new Uint32Array(2))
    act([rand[0]*1048576+rand[1]%1048576,op>=12?state.rev:views[i],op,i,a,c])
  }catch(err){msg(err.message,true)}
})
if(location.protocol==='file:'){$('home').href='Second-Sitting.html';$('new').hidden=true}
if(location.hash.startsWith('#plan=')){
  const fields=location.hash.slice(6).split('.')
  const bounds=[[60,240],[60,360],[880,1020],[840,960],[5,30],[1,240],[1,240],[1,240]]
  if(fields.length===8&&fields.every((v,j)=>/^\d{1,4}$/.test(v)&&+v>=bounds[j][0]&&+v<=bounds[j][1])){
    const values=fields.map(Number)
    if(blank(values.slice(0,5)).available===values[6]&&values[7]<=values[6]){
      incoming=values
      $('shift').add(new Option('From planner','4',true,true))
    }
  }
  if(!incoming){
    $('new').disabled=$('solo').disabled=$('shift').disabled=true
    $('question').textContent='Cannot verify this transfer.'
    msg('Return to the planner and reopen the two desks. No sample has been substituted.',true)
  }
}
if(!location.hash.startsWith('#plan=')||incoming)describe()
if(drill){
  const refusal=location.hash==='#refusal',occupied=location.hash==='#busy'
  document.body.classList.add('exercise')
  if(refusal){
    $('shift').value='3';$('shelf').value=140;$('firm').value=210
  }
  start(true).then(()=>{
    const q=refusal?50:60
    practice([1,0,1,0,q,0]);practice([2,1,2,0,q,q])
    if(!refusal)practice([3,2,15,0,occupied?3:2,1])
    views=[state.rev,state.rev];latest=[0,0]
    draw()
    $('question').textContent='Desk A packed '+q+' sets. '+(refusal?'':occupied?'You started the third crate. ':'You stopped after two crates. ')+'The driver now expects 14:51.'
    msg('Local rehearsal · Choose Report delay before the school leaves. '+(refusal?'The later group cannot wait.':'Can both groups still collect?'))
    if(innerWidth<750)$('message').scrollIntoView({block:'start'})
  })
}else if(incoming){
  try{
    const token=sessionStorage.getItem('ss-start')
    sessionStorage.removeItem('ss-start')
    const [packed,time]=JSON.parse(token||'[]')
    if(packed===incoming.join('.')&&Date.now()-time>=0&&Date.now()-time<30000)start(false)
  }catch{ /* Require a manual start if storage is unavailable. */ }
}else if(room)start(false,room)
else if(location.hash&&!location.hash.startsWith('#plan='))msg('Incomplete shift link. Ask for the full link before continuing.',true)
