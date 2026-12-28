const api='https://wjhjgcbogqwspksc6opmhkgfim0lysne.lambda-url.eu-north-1.on.aws/team'
const $=id=>document.getElementById(id)
const plans=[[120,180,930,890,20],[120,210,930,855,10],[120,180,930,855,10]]
const hh=m=>Math.floor(m/60)+':'+String(m%60).padStart(2,'0')
const names=['A','B']
const clone=x=>JSON.parse(JSON.stringify(x))
let key='',state,local=false,busy=false,pending,latest=[0,0],edits={},last=[null,null],views=[0,0]
const room=location.hash.match(/^#shift=([a-f0-9]{32})$/)?.[1]
const num=(id,label,v,min,max)=>'<label>'+label+'<input id="'+id+'" type="number" step="1" min="'+min+'" max="'+max+'" required value="'+v+'"></label>'
const button=(txt,act,i,cls='')=>'<button class="'+cls+'" data-act="'+act+'" data-i="'+i+'">'+txt+'</button>'
const msg=(s,bad=false)=>{$('message').textContent=s;$('message').className=bad?'warn':''}
const controls=()=>document.querySelectorAll('button,select,input')
function lock(v){busy=v;controls().forEach(b=>b.disabled=v)}
function blank(plan){
  const [stock,firm,due,at,d]=plan
  const pairs=Math.max(0,Math.min(3,Math.floor((due-840)/(2*d)),Math.floor((due-at)/d)))
  const available=Math.max(0,Math.min(stock,stock+pairs*60-firm))
  const order=[]
  let t=840
  for(let i=0;i<2*pairs;i++){
    const cup=Number(i>=pairs)
    if(cup)t=Math.max(t,at)
    order.push([cup,t,t+d]);t+=d
  }
  return {plan,rev:0,available,desks:[[0,0,0,0,0,0],[0,0,0,0,0,0]],events:[],order}
}
function practice(e){
  const [id,rev,op,i,a,b]=e
  const row=state.desks[i], [n,p,t,out,r,s]=row
  let status='ok'
  if(!op)status='read'
  else if(state.events.some(x=>x[0]===id))status='repeat'
  else if(state.rev!==rev)status='stale'
  else if(state.rev>=64)status='full'
  else if(op===1){
    if(n||!a)status='invalid'
    else if(a>state.available)status='hold'
    else {row[0]=a;state.available-=a}
  }else if(op===2&&n&&!out&&Math.max(a,b)<=n){row[1]=a;row[2]=b}
  else if(op===3&&n&&!out){if(p===n&&t===n)row[3]=n;else status='short'}
  else if(op===4&&out&&a>=r&&b>=s&&Math.max(a,b)<=out){row[4]=a;row[5]=b}
  else status='invalid'
  if(status==='ok'){state.rev++;state.events.push(e)}
  return {...clone(state),status}
}
function check(id){
  const x=$(id)
  if(!x.reportValidity())throw Error('Check the highlighted whole number.')
  return x.valueAsNumber
}
function plan(){
  if(+$('shift').value!==3)return plans[+$('shift').value]
  return [check('shelf'),check('firm'),check('due'),check('arrival'),check('mins')]
}
function facts(s){
  const [stock,firm,due,arrival,d]=s.plan
  const total=s.desks.reduce((n,x)=>n+x[0],0)
  const count=Math.min(s.order.filter(x=>x[0]).length,s.order.filter(x=>!x[0]).length)*60
  const ready=stock-total+count
  $('book').innerHTML='<div>On shelf at 14:00<b>'+stock+' sets</b></div><div>Promised by '+hh(due)+'<b>'+firm+' sets</b></div><div>Still free to allocate<b>'+s.available+' sets</b></div><details><summary>Why? '+(stock-total)+' unallocated + '+count+' from returns = '+ready+' by '+hh(due)+'</summary><p>'+total+' set(s) reserved or out. Tumblers arrive at '+hh(arrival)+'. One check takes '+d+' min. Each completed crate adds 60 pieces. Stock stays provisional until inspection.</p><p>'+s.order.map(([k,a,b])=>(k?'Tumblers':'Plates')+' '+hh(a)+'–'+hh(b)).join(' · ')+'</p></details>'
}
function label(n,a,b){
  const text=(x,k)=>x>0?x+' '+k+(x===1?'':'s'):''
  return [text(n-a,'plate'),text(n-b,'tumbler')].filter(Boolean).join(' and ')
}
function panel(i){
  const [n,p,t,out,r,s]=state.desks[i]
  const old=views[i]!==state.rev
  const fields=(op,a,b)=>'<div class="row">'+num('p'+i,'Plates',edits['p'+i]??a,op===4?r:0,n)+num('t'+i,'Tumblers',edits['t'+i]??b,op===4?s:0,n)+button(op===2?'Check packing':'Record return',op,i,'bold')+'</div>'
  let body=''
  if(!n){
    const left=old?latest[i]:state.available
    body='<p class="num">'+(left?left+(old?' in earlier preview':' available'):'Hold this request')+'</p>'
    if(old)body+='<p class="warn">Earlier preview. Check this request against the latest shift.</p>'
    if(left)body+='<div class="row">'+num('q'+i,'Sets requested',edits['q'+i]??Math.min(60,left),1,240)+button(old?'Check and reserve':'Reserve sets',1,i,'bold')+'</div>'
    else body+='<p>Keep the remaining stock for '+hh(state.plan[2])+'. No new sets can leave.</p>'
  }else if(!out){
    const saved=state.events.some(e=>e[2]===2&&e[3]===i)
    body='<p class="num">'+n+' reserved</p><p>Count each piece before the school leaves.</p>'
    if(saved)body+=p===n&&t===n?'<p class="good">All '+n+' sets packed. Ready for pickup.</p>':'<p class="warn">Hold · '+Math.min(p,t)+' complete. Find '+label(n,p,t)+'.</p>'
    body+=fields(2,saved?p:'',saved?t:'')
    if(p===n&&t===n)body+='<div class="row">'+button('Confirm pickup · '+n+' sets',3,i,'sun')+'</div>'
  }else{
    body='<p class="num">'+out+' sets out</p>'
    if(r===n&&s===n)body='<p class="num">All '+out+' returned</p><p class="good">Nothing owed. Keep these pieces separate for inspection.</p>'
    else body+='<p class="warn">Outstanding · '+label(n,r,s)+'</p><p>Enter total returns so far, including previous bags.</p>'+fields(4,r,s)
  }
  return '<article class="panel"><h2>Desk '+names[i]+'</h2>'+body+(last[i]?'<div class="row">'+button('Retry last receipt',8,i)+'</div>':'')+'<small>Revision '+views[i]+' · '+(out?'Pickup recorded':n?'Stock allocated':'Preview only')+'</small></article>'
}
function draw(){
  facts(state)
  $('controls').hidden=false
  $('mode').textContent=(local?'Local practice · This tab only':'Shared on AWS · 24 hours')+' · Revision '+state.rev
  $('open').hidden=$('copy').hidden=local
  $('open').href=location.href
  $('desks').innerHTML=panel(0)+panel(1)
  const list=state.events.map(([,v,op,i,a,b],j)=>{
    const what=['','Reserved '+a+' sets','Packed '+a+' plates and '+b+' tumblers','Pickup confirmed','Returned so far · '+a+' plates and '+b+' tumblers','Opening count updated to '+a,'Booking moved to '+hh(a)]
    return '<li>Desk '+names[i]+' · '+what[op]+'</li>'
  }).join('')
  $('receipt').innerHTML='<h3>Count once, prove twice</h3><p>Reservations, corrected counts, collections and returns stay on one receipt.</p>'+(list?'<ol>'+list+'</ol>':'<p>No pieces have moved.</p>')
}
async function request(payload){
  const r=await fetch(api,{method:'POST',headers:{'content-type':'application/json','x-shift-consent':'team'},body:JSON.stringify(payload),signal:AbortSignal.timeout(15000)})
  if(!r.ok)throw Error(r.status===429?'AWS demo limit reached.':'No confirmation from AWS.')
  const x=await r.json()
  if(x.status==='expired')throw Error('This link is expired or unavailable.')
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
    local=useLocal;key=join||result.room||'';state=result;pending=null
    if(location.protocol!=='file:')history.replaceState(null,'',location.pathname+(key?'#shift='+key:''))
    views=[state.rev,state.rev];latest=[state.available,state.available];edits={};last=[null,null]
    $('settings').hidden=true
    $('shift').value=String(plans.findIndex(x=>x.join()===state.plan.join())<0?3:plans.findIndex(x=>x.join()===state.plan.join()))
    $('question').textContent='One shelf. Two requests. The booking at '+hh(state.plan[2])+' comes first.'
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
    if(op===0){views=[x.rev,x.rev];latest=[x.available,x.available];edits={}}
    else{
      views[i]=x.rev;latest[i]=x.available;clearEdits(i)
      if(x.status==='ok')last[i]=e
      if(x.status==='stale'&&op===1&&x.available>0)edits['q'+i]=Math.min(e[4],x.available)
    }
    const replies={read:'Both desks refreshed. Recheck the counts before continuing.',
      repeat:'Same receipt. Nothing was counted twice.',stale:'Shift changed. Desk '+names[i]+' made no change. '+x.available+' sets still available. Review before continuing.',
      id_conflict:'Receipt mismatch. Nothing changed.',full:'Shift full. Keep this receipt and stop.',
      short:'Packing is short. Hold the pickup.',hold:'Hold. Only '+x.available+' sets are available.',
      invalid:'The counts or step do not match the current receipt. No change.',
      ok:['','Stock reserved. The school has not collected yet.','Packing count saved. Check the balance below.','Pickup recorded once. Check returns separately.','Return totals saved. Keep them out of ready stock.'][op]}
    draw()
    msg(replies[x.status]||'Refresh and check the receipt.',!['ok','read','repeat'].includes(x.status))
  }catch(err){
    msg(err.message+' Stop. The outcome is unknown. Retry the identical request before continuing.',true)
    $('message').insertAdjacentHTML('beforeend',' '+button('Retry request',9,i))
  }finally{
    lock(false)
    if(pending)controls().forEach(b=>b.disabled=b.dataset.act!=='9')
  }
}
function describe(){
  if(pending)return
  if(state){$('settings').hidden=$('shift').value!=='3';msg('Choose Start or Practise to replace the current view. This shift has not changed.');return}
  $('settings').hidden=$('shift').value!=='3'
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
  edits[e.target.id]=e.target.value
  if(e.target.id[0]!=='q'){
    const b=e.target.closest('article').querySelector('[data-act="3"]')
    if(b)b.hidden=true
  }
}}
$('sync').onclick=()=>{if(pending)return;act([0,0,0,0,0,0])}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);msg('Link copied. Share only with the other desk.')}catch{msg('Copy the full address above, including the shift fragment.',true)}}
$('print').onclick=()=>window.print()
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]')
  if(!b||busy)return
  const op=+b.dataset.act,i=+b.dataset.i
  if(op===9){if(pending)act(pending);return}
  if(pending)return
  if(op===8){if(last[i])act(last[i]);return}
  try{
    let a=0,c=0
    if(op===1)a=check('q'+i)
    if(op===2||op===4){a=check('p'+i);c=check('t'+i)}
    const rand=crypto.getRandomValues(new Uint32Array(2))
    act([rand[0]*1048576+rand[1]%1048576,views[i],op,i,a,c])
  }catch(err){msg(err.message,true)}
})
if(location.protocol==='file:'){$('home').href='Second-Sitting.html';$('new').hidden=true}
describe()
if(room)start(false,room)
else if(location.hash)msg('Incomplete shift link. Ask for the full link before continuing.',true)
