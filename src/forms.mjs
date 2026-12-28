import {hh,kinds,piece,unit,tag,validatePlan,parseClock} from './model.mjs'
import {icon} from './art.mjs'
import {button, titleCase} from './paint.mjs'
import {expandBatches,batchSummary} from './batches.mjs'

const field=(key,label,value,max=9999,min=0)=>`<label>${label}<input required name="${key}" type="number" step="1" min="${min}" max="${max}" inputmode="numeric" value="${value}"></label>`
const timeField=(key,label,value)=>`<label>${label}<input type="time" required name="${key}" value="${Number.isInteger(value)?hh(value):''}"></label>`
const choose=(key,label,options,selected)=>`<label>${label}<select name="${key}">${options.map(([id,text])=>'<option value="'+id+'"'+(id===selected?' selected':'')+'>'+text+'</option>').join('')}</select></label>`
const note='<div class="problem" role="alert" hidden></div>'
const submit=(text,id='')=>`<div class="commit">${note}<div class="actions">${button('close','Cancel','textbutton')}<button class="solid" type="submit" ${id}>${text} ${icon('arrow')}</button></div></div>`
function fieldsFor(j,i,p){
  const k=kinds[p.kind]
  return `${choose('type'+i,'Pieces',[['a',k.a],['b',k.b]],j.type)}${field('n'+i,'Count',j.qty,9999,1)}${field('h'+i,'Held',j.held)}${timeField('t'+i,'Arrival',j.at)}${field('m'+i,'Minutes',j.mins,90,1)}`
}
function openingFields(p){
  const info=kinds[p.kind]
  return `<h3>On the shelf</h3><div class="fields triplet">${timeField('now','Request time',p.now)}${field('a','Ready '+info.a,p.a)}${field('b','Ready '+info.b,p.b)}</div>
   <div class="fields dual">${field('qty','New request',p.qty,9999,1)}${choose('need','Per person',[p.kind==='sets'?['pair','One plate + one tumbler']:['either','Either cup size'],['a',info.A+' only'],['b',info.B+' only']],p.need)}</div>
   <h3>Confirmed pickups</h3>
   <p class="small">Reserve exact quantities. Use local times on one day, at or after the request.</p>`
}
export function editView(p){
  const info=kinds[p.kind]
  return `<form id="editForm" novalidate>
  <div class="form-area">
   <div class="actions">${button('fresh','Start a new plan','outline')}${p.jobs.length?button('clearJobs','Ignore all returns','textbutton'):''}</div>
   ${openingFields(p)}
   ${p.orders.map((o,i)=>`<div class="fields firm">${timeField('time'+i,'Pickup '+(i+1),o.time)}${field('a'+i,titleCase(info.a),o.a)}${field('b'+i,titleCase(info.b),o.b)}${p.orders.length>1?button('delOrder-'+i,icon('close'),'round','aria-label="Remove pickup '+(i+1)+'"'):''}</div>`).join('')}
   ${p.orders.length<3?button('addOrder',icon('plus')+' Pickup','textbutton'):''}
   <div><h3>Crates in the current queue</h3>
   <p class="small">Enter the time the crate can reach the station. For crates already here, use the request time. Include all preparation, inspection and packing in the minutes. Held pieces stay out of circulation.</p>
   ${p.jobs.map((j,i)=>`<div class="fields crateform"><b>${i+1}</b>${fieldsFor(j,i,p)}${button('delJob-'+i,icon('close'),'round','aria-label="Remove crate '+(i+1)+'"')}</div>`).join('')}
   ${p.jobs.length<8?button('addJob',icon('plus')+' Crate','textbutton'):''}
  </div></div>${submit('Check this plan')}</form>`
}
function pickupRow(kind,i){
  const info=kinds[kind]
  return `<div class="fields firm" data-reserve="${i}">
    <label><span class="reserve-label">Pickup ${i+1}</span><input type="time" required name="time${i}"></label>
    ${field('a'+i,titleCase(info.a),'')}${field('b'+i,titleCase(info.b),'')}
    ${i?button('dropPickup-'+i,icon('close'),'round','aria-label="Remove pickup '+(i+1)+'"'):''}</div>`
}
function batchRow(kind,type,i){
  const info=kinds[kind]
  const name=kind==='sets'?info[type.toUpperCase()]+' crates':'Crates of '+info[type]
  return `<section class="batch" data-pack="${i}" data-item="${type}">
    <div class="row"><b>${name}</b>${button('dropBatch-'+i,icon('close'),'round','aria-label="Remove delivery"')}</div>
    <div class="fields batch-inputs">
      ${timeField('eta'+i,'Arrival',null)}
      ${field('count'+i,'Crates',1,8,1)}
      ${field('size'+i,titleCase(info[type])+' each','',9999,1)}
      ${field('work'+i,'Min per crate','',90,1)}
    </div>
  </section>`
}
export function quickView(kind){
  const info=kinds[kind]
  const add=type=>button('pack-'+type,icon('plus')+' '+(kind==='sets'?info[type.toUpperCase()]+' crates':titleCase(info[type])),'outline')
  const p={kind,now:null,a:'',b:'',qty:'',need:kind==='sets'?'pair':'either'}
  return `<form id="quickForm" data-kind="${kind}" data-next="1" novalidate>
    ${kind==='sets'?button('scan','Scan My Shift · Read a photo','outline'):''}
    <p class="small">Enter 0 for an unused item. Include only counted, ready pieces in the shelf totals.</p>
    ${openingFields(p)}
    <div id="reserves">${pickupRow(kind,0)}</div>
    ${button('reserve',icon('plus')+' Add pickup','textbutton')}
    <h3>Incoming crates <span class="hint">Optional</span></h3>
    <p class="small">Group crates with the same arrival, usable count and check time. Include washing and packing in the minutes. For crates already here, use the request time.</p>
    <div id="batches"></div>
    <div class="actions">${add('a')}${add('b')}</div>
    <div class="batch-total" id="batchTotal" role="status">${batchSummary(kind,[],0)}</div>
    ${submit('Check this plan')}
  </form>`
}
function batchData(f){
  const n=key=>readNumber(f,key)
  return [...f.querySelectorAll('[data-pack]')].map(el=>{
    const i=el.dataset.pack
    return {type:el.dataset.item,count:n('count'+i),qty:n('size'+i),at:n('eta'+i),mins:n('work'+i)}
  })
}
export function quickTotal(f){
  const out=f.querySelector('#batchTotal')
  const incomplete=[...f.querySelectorAll('.batch input')].some(x=>!x.value)
  const now=parseClock(f.elements.namedItem('now').value)
  out.classList.remove('invalid')
  if(incomplete){out.textContent='Complete each delivery or remove its row. Up to eight crates in total.';return}
  try{out.textContent=batchSummary(f.dataset.kind,batchData(f),now)}
  catch(e){out.textContent=e.message;out.classList.add('invalid')}
}
export function changeQuick(f,id,n){
  const kind=f.dataset.kind
  const packs=f.querySelector('#batches'),reserves=f.querySelector('#reserves')
  let focus
  if(id==='reserve'||id==='pack'){
    const where=id==='pack'?packs:reserves
    if(where.children.length>=(id==='pack'?8:3))return
    const i=Number(f.dataset.next)
    f.dataset.next=String(i+1)
    where.insertAdjacentHTML('beforeend',id==='pack'?batchRow(kind,n,i):pickupRow(kind,i))
    focus=where.lastElementChild.querySelector('input')
  }else{
    const pack=id==='dropBatch'
    f.querySelector('[data-'+(pack?'pack':'reserve')+'="'+n+'"]')?.remove()
    focus=f.querySelector('[data-do="'+(pack?'pack-a':'reserve')+'"]')
  }
  Array.from(reserves.children).forEach((row,i)=>{
    row.querySelector('.reserve-label').textContent='Pickup '+(i+1)
    row.querySelector('button')?.setAttribute('aria-label','Remove pickup '+(i+1))
  })
  Array.from(packs.children).forEach((row,i)=>{
    row.querySelector('button').setAttribute('aria-label','Remove delivery '+(i+1))
    row.setAttribute('aria-label','Delivery '+(i+1)+' · '+row.querySelector('b').textContent)
  })
  f.querySelector('[data-do="reserve"]').hidden=reserves.children.length===3
  f.querySelectorAll('[data-do^="pack-"]').forEach(b=>b.disabled=packs.children.length===8)
  f.querySelector('.problem').hidden=true
  quickTotal(f)
  focus?.focus({preventScroll:true})
  focus?.scrollIntoView({block:'center'})
}
export function readQuick(f){
  const val=k=>readNumber(f,k)
  const now=val('now'),a=val('a'),b=val('b'),qty=val('qty')
  const orders=[...f.querySelectorAll('[data-reserve]')].map(el=>{
    const i=el.dataset.reserve
    return {time:val('time'+i),a:val('a'+i),b:val('b'+i)}
  })
  return validatePlan({v:1,kind:f.dataset.kind,now,a,b,qty,need:f.elements.namedItem('need').value,orders,
    jobs:expandBatches(batchData(f),now)})
}
export function jobView(p,i,ids){
  const j=p.jobs[i],n=ids.indexOf(i)
  return `<form id="jobForm" data-job="${i}" novalidate>
  <p>One crate occupies the station until its check is complete. Held pieces stay unavailable.</p>
  <div class="fields onecrate">${fieldsFor(j,i,p)}${choose('position','Place in queue',ids.map((_,k)=>[String(k),'Position '+(k+1)]),String(n))}</div>
  <div class="actions">${button('hold',icon('minus')+' Hold one piece','outline')}${button('release','Clear holds','textbutton')}</div>
  <p class="small">Saving uses the visible crate order as the new list. Forecast only.</p>
  ${submit('Save crate')}</form>`
}
function readNumber(f,name){
  const input=f.elements.namedItem(name)
  const n=input.type==='time'?parseClock(input.value):input.valueAsNumber
  if(!Number.isInteger(n)){input.focus();throw Error('Fill in every count and time. Use whole numbers.')}
  return n
}
function readJob(f,i){
  return {type:f.elements.namedItem('type'+i).value,qty:readNumber(f,'n'+i),held:readNumber(f,'h'+i),at:readNumber(f,'t'+i),mins:readNumber(f,'m'+i)}
}
export function readAll(f,p,skipReturns=false){
  const val=k=>readNumber(f,k)
  return {v:1,kind:p.kind,now:val('now'),a:val('a'),b:val('b'),qty:val('qty'),need:f.elements.namedItem('need').value,
    orders:p.orders.map((_,i)=>({time:val('time'+i),a:val('a'+i),b:val('b'+i)})),
    jobs:skipReturns?[]:p.jobs.map((_,i)=>readJob(f,i))}
}
export function readSingle(f,p,ids){
  const i=Number(f.dataset.job),order=ids.slice()
  order.splice(order.indexOf(i),1)
  order.splice(Number(f.elements.namedItem('position').value),0,i)
  return validatePlan({...p,jobs:order.map(k=>k===i?readJob(f,i):p.jobs[k])})
}
