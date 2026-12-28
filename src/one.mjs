import {checkSlip} from './handoff.mjs'
import {solve} from './solver.mjs'
import {validatePlan,hh} from './model.mjs'
import {scanEndpoint} from './scan.mjs'

// A check consumes the station before any crate is processed. A lower count
// can only reduce the feasible offer for a fixed order, so the joint lower
// corner covers all unresolved counts without a probability assumption.
export function oneCheck(p,flags,bounds,cost,choice=-1,loss=0){
  validatePlan(p)
  const int=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
  if(p.kind!=='sets'||p.need!=='pair'||flags.length!==2||bounds.length!==2||flags[0]===flags[1]||
    flags.some((id,k)=>!int(id,p.jobs.length-1)||!int(bounds[k],p.jobs[id].qty-p.jobs[id].held)||!bounds[k])||
    !int(cost,90)||!cost||![-1,0,1].includes(choice)||!int(loss,choice<0?0:bounds[choice]))
    throw Error('Choose two different crates and valid whole numbers. Each possible loss must fit its usable count.')
  if(p.orders.some(o=>o.time<p.now+cost))throw Error('The check runs past a pickup. Shorten it or plan without a check.')
  function run(delayed,seen=-1,missing=0){
    const now=p.now+(delayed?cost:0)
    const jobs=p.jobs.map((j,id)=>{
      const k=flags.indexOf(id)
      return {...j,at:Math.max(now,j.at),held:j.held+(k<0?0:k===seen?missing:bounds[k])}
    })
    const plan={...p,now,jobs},s=solve(plan)
    return {offer:Math.min(plan.qty,s.max),ids:s.pick.ids,plan,steps:s.pick.steps}
  }
  const now=run(false),floor=run(true),clean=[run(true,0),run(true,1)]
  const values=[now.offer,floor.offer,...clean.map(r=>r.offer)]
  const pick=values[1]<values[0]||Math.max(values[2],values[3])<=values[0]?-1:values[2]>=values[3]?0:1
  const result=choice<0?now:loss===0?clean[choice]:loss===bounds[choice]?floor:run(true,choice,loss)
  const sheet=[p.now,p.a,p.b,p.qty,p.orders.map(o=>[o.time,o.a,o.b]),
    p.jobs.map(j=>[j.type==='a'?0:1,j.qty,j.held,j.at,j.mins]),result.ids]
  return {values,pick,result,payload:[sheet,[...flags,...bounds,cost,choice,loss]]}
}

export async function verifyOne(calc,send=fetch){
  const res=await send(scanEndpoint.replace(/scan$/,'verify'),{method:'POST',credentials:'omit',
    referrerPolicy:'no-referrer',redirect:'error',headers:{'content-type':'application/json','x-shift-consent':'verify'},
    body:JSON.stringify(calc.payload),signal:AbortSignal.timeout(18000)})
  if(!res.ok)throw Error('Check unavailable')
  const data=await res.json(),r=calc.result
  const n=r.ids.reduce((v,_,i)=>v*(i+1),1)
  if(!Array.isArray(data)||data.length!==7||!data.every(Number.isInteger))throw Error('Unexpected answer')
  return [...calc.values,r.offer,r.offer,n].every((v,i)=>v===data[i])?n:0
}

export function asPairs([now,a,b,qty,orders,jobs]){
  return validatePlan({v:1,kind:'sets',need:'pair',now,a,b,qty,orders:orders.map(([time,a,b])=>({time,a,b})),
    jobs:jobs.map(([k,qty,held,at,mins])=>({type:k?'b':'a',qty,held,at,mins}))})
}

export const oneShifts=[
  [[780,108,93,62,[[852,162,152]],[[1,51,6,805,15],[0,55,0,808,13],[0,40,5,813,12],[1,49,2,804,14],[0,62,6,783,17],[1,77,5,807,15],[1,74,5,784,20]]],[1,5]],
  [[780,101,95,48,[[858,161,174]],[[1,44,5,811,16],[0,58,2,791,11],[1,38,0,802,15],[0,68,2,793,13],[1,64,4,783,20],[0,58,3,813,20],[0,41,0,801,15]]],[0,1]]
]

export function oneDesk(show,imported=null,index=0,sendSlip){
  const [raw,defaults]=oneShifts[index]
  const p=imported||asPairs(raw),el=id=>document.getElementById(id)
  const usable=j=>j.qty-j.held,units=j=>j.type==='a'?'plates':'tumblers'
  const ids=p.jobs.flatMap((j,i)=>usable(j)?[i]:[])
  const label=i=>'C'+(i+1)+' · '+usable(p.jobs[i])+' '+units(p.jobs[i])
  let flags=imported?ids.slice(0,2):defaults,bounds=imported?[0,0]:[9,9],cost=5
  const config=()=>`<details id="ocSetup" ${imported?'open':''}><summary>Change records, limits or minutes</summary>
    <p>Use documented limits only. If a count is unknown or outside its bound, stop and check the source.</p>
    ${flags.map((id,k)=>`<div class="ocFields"><label>Record ${'AB'[k]}<select id="ocId${k}">${ids.map(i=>'<option value="'+i+'" '+(id===i?'selected':'')+'>'+label(i)+'</option>').join('')}</select></label><label>Up to this many fewer<input type="number" id="ocBound${k}" min="1" max="9999" value="${bounds[k]||''}"></label></div>`).join('')}
    <div class="ocFields"><label>Minutes to check<input id="ocCost" type="number" min="1" max="90" value="5"></label><button class="solid" id="ocApply">Compare choices</button></div></details>`
  show('One Check Left',`<section class="oc"><div class="ocNav"><b>${imported?'Register estimate':index?'Practice · Register 7':'Practice · Register 8'}</b>
  ${imported?'':`<button class="link" id="ocOther">${index?'Try the 57-set case':'When should I skip the check?'}</button>`}</div>
  <div id="ocReport"></div><div role="alert" id="ocError"></div>${config()}
  <details><summary>Source register and assumptions</summary>
  <p>At ${hh(p.now)} there are ${p.a} plates and ${p.b} tumblers ready. The request is for ${p.qty} sets. Each source record can be checked before its crate arrives. The requester can wait. Checking blocks the station. A crate finishing at pickup counts.</p>
  ${p.orders.map(o=>'<b>'+hh(o.time)+' · '+o.a+' plates and '+o.b+' tumblers due</b><br>').join('')}
  ${p.jobs.map((j,i)=>'<div>'+label(i)+' usable · '+hh(j.at)+' · '+j.mins+' min</div>').join('')}</details>
  <p class="small">Planning only. Always verify the source and inspect returned items before release.</p></section>`,true)
  const report=el('ocReport'),err=el('ocError'),setup=el('ocSetup')
  let revision=0
  if(!imported)el('ocOther').onclick=()=>oneDesk(show,null,1-index,sendSlip)
  function reset(){
    revision++;report.replaceChildren();err.textContent=''
  }
  setup.oninput=reset
  el('ocApply').onclick=()=>{
    flags=[0,1].map(k=>Number(el('ocId'+k).value))
    bounds=[0,1].map(k=>el('ocBound'+k).valueAsNumber)
    cost=el('ocCost').valueAsNumber
    render()
  }
  const say=n=>n<0?'Booking short':n+' sets'
  function render(choice=-1,loss=0){
    reset()
    let calc
    try{calc=oneCheck(p,flags,bounds,cost,choice,loss)}
    catch(e){err.textContent=e.message;setup.open=true;return}
    const {values:[now,floor,a,b],result,pick}=calc,version=revision
    setup.open=false
    const id=k=>'C'+(flags[k]+1)
    const best=pick<0?'Keep the current offer':'Check '+id(pick)+' first'
    const why=floor<now?'Even the time spent checking puts the offer at risk.':pick<0?'Neither check raises the offer.':'A clean record could add '+([a,b][pick]-now)+' sets. Even at worst, '+now+' still fit.'
    const after=choice>=0
    const cutoff=Math.max(...p.orders.map(o=>o.time))
    const last=result.steps.filter(j=>j.time<=cutoff)
    const queue=last.map(j=>'C'+(j.id+1)).join(' → ')
    const explains=after&&p.orders.length===1&&result.offer>=0
    const o=p.orders[0],left=key=>p[key]+last.reduce((v,j)=>v+j[key],0)-o[key]
    const balance=explains?'<br>After reserving the booking · '+left('a')+' plates and '+left('b')+' tumblers left.':''
    const line=after?id(choice)+' checked · '+(loss?loss+' fewer':'count confirmed'):'Without an extra check'
    const head=after?'Revised estimate':now<0?'Review the booking':best
    const status=result.offer<0?'Stop and reconcile the booking before lending.':after?'Allow for '+bounds[1-choice]+' fewer in '+id(1-choice)+'. '+(result.offer<now?'This check cost capacity.':result.offer>now?'You gained '+(result.offer-now)+' sets.':'No extra sets.'):now<0?'The lower counts cannot protect this booking. Stop and verify.':why
    const online=location.origin==='https://main.d1y5r7za0sxewu.amplifyapp.com'
    report.innerHTML=`<div class="ocBill"><div>${line}<strong>${say(result.offer)}</strong>${hh(result.plan.now)} · ${p.qty} requested</div><div><h3>${head}</h3>${status}</div></div>
    <p>${cost} min to check one record. ${floor<0?'At the lower bounds a check leaves a booking short.':'If both counts are low, '+floor+' sets fit after checking.'}</p>
    <div class="ocRow ocHeader"><span>Usable count</span><span>If confirmed</span><span>Check one</span></div>
    ${flags.map((i,k)=>`<div class="ocRow"><span><b>${label(i)}</b><br>Possibly ${bounds[k]} fewer</span><strong>${say([a,b][k])}</strong><button class="outline" id="ocDo${k}" ${after?'disabled':''}>${choice===k?'Checked':'Check'} ${id(k)}</button></div>`).join('')}
    <div id="ocReveal"></div>
    <div class="ocOrder"><b>${result.offer<0?'Hold the loan':queue||'Shelf stock only'}</b><br>${result.offer<0?'Reconcile the booking before lending.':(last.length?'Last check '+hh(last.at(-1).time)+' · ':'')+'Pickup'+(p.orders.length>1?'s':'')+' '+p.orders.map(o=>hh(o.time)).join(', ')}${balance}</div>
    <div class="ocNav">${online?'<button class="solid" id="ocAWS">Verify on AWS</button>':''}${after?'<button class="link" id="ocReset">Reset decision</button>':'<button class="link" id="ocKeep">Skip the check</button>'}</div>
    <div role="status" id="ocStatus">${online?'Optional. Send numeric counts, times, types, limits and queue positions to Stockholm. No file or AI. Limited checks.':'Offline calculation. Online verification is optional.'}</div><div id="ocPass"></div>`
    const pass=el('ocPass')
    function offerSlip(){
      if(result.offer<1||!sendSlip)return
      const slip=checkSlip(calc,!imported)
      pass.innerHTML='<div class="ocNav"><button class="solid" id="ocReview">Review desk slip →</button><small>Plan only · Nothing issued</small></div>'
      el('ocReview').onclick=()=>{
        pass.innerHTML='<div class="ocReview"><h3>'+slip.n+' sets at '+hh(slip.time)+'</h3>'+slip.records.map(t=>'<div>'+t+'</div>').join('')+
          '<p><b>Desk order</b> · '+slip.ids.map(i=>'C'+(i+1)).join(' → ')+'</p><p>Confirm the source and limits. Check the shelf separately before lending.</p><button id="ocSend" class="solid">Confirm plan and create slip</button></div>'
        el('ocSend').onclick=()=>{if(version===revision)sendSlip(slip.key)}
        el('ocSend').focus()
      }
    }
    if(after){
      offerSlip()
      el('ocReset').onclick=()=>render()
      report.closest('dialog').scrollTop=0
      el('popTitle').focus({preventScroll:true})
    }
    else{
      el('ocKeep').onclick=()=>{
        el('ocReveal').innerHTML='<b>No extra check · '+say(now)+' at '+hh(p.now)+'</b> <button class="link" id="ocBack">Compare again</button>'
        el('ocDo0').disabled=el('ocDo1').disabled=el('ocKeep').disabled=true
        offerSlip()
        el('ocBack').onclick=()=>render()
      }
      flags.forEach((i,k)=>el('ocDo'+k).onclick=()=>{
        const n=usable(p.jobs[i])
        el('ocReveal').innerHTML=`<label>How many usable in ${id(k)}? <input type="number" id="ocFound" min="${n-bounds[k]}" max="${n}" placeholder="${n-bounds[k]}–${n}"></label> <button class="solid" id="ocConfirm">Apply count</button> ${imported?'':'<button class="link" id="ocClean">Try all '+n+'</button>'}<div id="ocNote" role="alert"></div>`
        el('ocFound').focus()
        const retire=()=>{
          revision++
          const aws=el('ocAWS')
          if(aws)aws.disabled=true
          const status=el('ocStatus')
          status.className=''
          status.textContent='Pending count. Apply the result or reset the comparison.'
          el('ocKeep').textContent='Reset decision'
          el('ocKeep').onclick=()=>render()
        }
        el('ocFound').oninput=retire
        const applyCount=found=>{
          if(!Number.isInteger(found)||found<n-bounds[k]||found>n){
            retire()
            el('ocNote').textContent='Stop. The estimate is invalid. Correct the register or enter a verified count within range.'
            report.querySelector('.ocBill strong').textContent='On hold'
            report.querySelector('.ocOrder').hidden=true
            el('ocDo0').disabled=el('ocDo1').disabled=true
            return
          }
          render(k,n-found)
        }
        el('ocConfirm').onclick=()=>applyCount(el('ocFound').valueAsNumber)
        if(!imported)el('ocClean').onclick=()=>applyCount(n)
      })
    }
    if(online)el('ocAWS').onclick=async()=>{
      const check=el('ocAWS'),answer=el('ocStatus')
      check.disabled=true;pass.hidden=true;answer.textContent='Checking every order and both lower bounds…'
      let n
      try{n=await verifyOne(calc)}catch{
        if(version===revision&&answer.isConnected){pass.hidden=false;check.disabled=false;answer.textContent='AWS unavailable. Local estimate only. Try again later.'}
        return
      }
      if(version!==revision||!answer.isConnected)return
      pass.hidden=!n
      answer.className=n?'ocAgree':'problem'
      answer.textContent=n?'AWS agrees · '+say(result.offer)+' · '+n.toLocaleString('en-US')+' orders per scenario. Verify the source separately.':'Stop. Calculations disagree. Review your register.'
      if(!n)report.querySelectorAll('button').forEach(b=>b.disabled=true)
    }
  }
  if(!imported)render()
}
