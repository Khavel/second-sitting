import {parseClock,validatePlan} from './model.mjs'
import {solve,inspect} from './solver.mjs'

export const registerExample=`Row,Time,Plates,Tumblers,Sets,Held,Minutes
Ready,14:00,120,120,60,,
Pickup1,15:30,180,180,,,
C1,14:00,60,0,,0,20
C2,14:00,60,0,,0,20
C3,14:00,60,0,,0,20
C4,14:50,0,60,,0,20
C5,14:50,0,60,,0,20
C6,14:50,0,60,,0,20
C7,14:00,60,0,,0,20`
const fields=registerExample.split('\n')[0].split(',')
export function readRegister(text){
  if(typeof text!=='string'||text.length>32000)throw Error('Use a UTF-8 register under 32 kB.')
  const lines=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').replace(/\n+$/,'').split('\n')
  const delim=['\t',',',';'].find(c=>lines[0].includes(c))
  if(!delim||lines.length<3||lines.length>13)throw Error('Include the header, Ready, 1–3 pickups and up to 8 crate rows.')
  // The supported cells are single scalar values. No embedded separators or multiline strings.
  const table=lines.map((line,i)=>{
    const row=line.split(delim).map(s=>s.trim().replace(/^"([^"]*)"$/,'$1').trim())
    if(row.length!==7||row.some(v=>v.includes('"')||v.length>48))throw Error('Line '+(i+1)+' needs seven short cells. Include empty columns. Remove embedded quotes or separators.')
    return row
  })
  const head=table.shift().map(x=>x.toLowerCase())
  const map=fields.map(x=>head.indexOf(x.toLowerCase()))
  if(map.includes(-1))throw Error('Use each header once. '+fields.join(' · '))
  return table.map(row=>map.map(i=>row[i]))
}
export function checkRegister(rows){
  const issues=[],orders=[],jobs=[]
  const fail=(r,c,msg)=>issues.push({r,c,msg: String.fromCharCode(65+c)+(r+2)+' · '+msg})
  let now,a,b,qty
  for(const [i,row] of rows.entries()){
    const [id,clock]=row
    const pickup=i>0&&/^pickup/i.test(id)
    const expected=!i?'Ready':pickup||i===1?'Pickup'+(orders.length+1):'C'+(jobs.length+1)
    if(id.toLowerCase()!==expected.toLowerCase())fail(i,0,'Expected '+expected+'. Check for a missing or repeated row.')
    if(pickup&&(jobs.length||orders.length>=3))fail(i,0,'Put up to three pickups before the crates.')
    if(i&&!pickup&&jobs.length>=8)fail(i,0,'Use up to eight crates.')
    const time=parseClock(clock.padStart(5,'0'))
    if(!/^\d{1,2}:\d\d$/.test(clock)||!Number.isInteger(time)||time<now)fail(i,1,'Use HH:MM on the same day, at or after the request.')
    const num=(c,min=0,max=9999)=>{
      const s=row[c],n=Number(s)
      if(!/^\d+$/.test(s)||n<min||n>max){fail(i,c,'Enter '+fields[c].toLowerCase()+' as a whole number from '+min+' to '+max+'.');return NaN}
      return n
    }
    const empty=(...cols)=>cols.forEach(c=>{if(row[c]!=='')fail(i,c,'Leave '+fields[c]+' empty here.')})
    const p=num(2),t=num(3)
    if(!i){now=time;a=p;b=t;qty=num(4,1);empty(5,6)}
    else if(pickup){
      if(p+t===0)fail(i,2,'A pickup needs at least one piece.')
      orders.push({time,a:p,b:t});empty(4,5,6)
    }else{
      empty(4)
      if(Number.isFinite(p+t)&&!!p===!!t)fail(i,3,'Use one type per crate. Enter zero for the other.')
      const held=num(5)
      if(held>p+t)fail(i,5,'Held exceeds the number of pieces.')
      jobs.push({type:p?'a':'b',qty:p+t,held,at:time,mins:num(6,1,90)})
    }
  }
  if(issues.length)return {issues}
  const plan=validatePlan({v:1,kind:'sets',now,a,b,qty,need:'pair',orders,jobs})
  const best=solve(plan),cap=x=>x<0?null:Math.min(qty,x)
  return {issues,plan,listed:cap(inspect(plan).max),offer:cap(best.max),order:best.pick.ids.map(i=>i+1)}
}

import {tag} from './model.mjs'
import {handoffPlan} from './bridge.mjs'
import {packDesk} from './handoff.mjs'
import {oneDesk} from './one.mjs'
import {scanEndpoint} from './scan.mjs'

export function queueNumbers({plan:p,order}){
  return [p.now,p.a,p.b,p.qty,p.orders.map(o=>[o.time,o.a,o.b]),
    p.jobs.map(j=>[j.type==='a'?0:1,j.qty,j.held,j.at,j.mins]),order.map(i=>i-1)]
}
export async function compareQueue(checked,send=fetch){
  const res=await send(scanEndpoint.replace(/scan$/,'verify'),{method:'POST',credentials:'omit',
    referrerPolicy:'no-referrer',redirect:'error',headers:{'content-type':'application/json','x-shift-consent':'verify'},
    body:JSON.stringify(queueNumbers(checked)),signal:AbortSignal.timeout(12000)})
  if(!res.ok)throw Error('Unavailable')
  const data=await res.json(),total=checked.order.reduce((n,_,i)=>n*(i+1),1)
  if(!Array.isArray(data)||data.length!==3||!data.every(Number.isInteger))throw Error('Invalid response')
  return data[2]===total&&data[0]===(checked.offer??-1)&&data[0]===data[1]?total:0
}
export const heldExample=`Row,Time,Plates,Tumblers,Sets,Held,Minutes
Ready,13:00,118,85,52,,
Pickup1,14:24,187,151,,,
C1,13:34,0,45,,0,12
C2,13:19,58,0,,2,16
C3,13:03,38,0,,5,12
C4,13:07,0,46,,0,19
C5,13:08,0,67,,2,17
C6,13:15,0,45,,3,20
C7,13:10,52,0,,4,15`
export function revisit(original,checked){
  if(!original?.plan||original.offer===null||!checked.plan||original.plan.jobs.length!==checked.plan.jobs.length)return null
  const allowed=inspect(checked.plan,original.order.map(i=>i-1)).max
  return {before:original.offer,same:allowed<0?null:Math.min(checked.plan.qty,allowed),after:checked.offer}
}

export function registerKey(checked){
  if(!checked?.offer||checked.issues.length)return null
  return packDesk(checked.plan,checked.order.map(n=>n-1),checked.plan.now,checked.offer)
}
export function openRegister(show,commit,challenge=false,sendSlip,startDesk){
  const el=id=>document.getElementById(id)
  show('Import a register',`<section class="register">
    <div id="regStart">
    <h3>Bring the counts you already have.</h3>
    <p>Copy seven columns from Excel or Google Sheets, including the header. Import runs on this device. An optional AWS check sends numbers only when requested.</p>
    <label for="regPaste">Paste cells for automatic review or open a CSV or TSV file</label>
    <textarea id="regPaste" spellcheck="false" maxlength="32001" rows="5" wrap="off" placeholder="${registerExample.split('\n').slice(0,4).join('\n')}"></textarea>
    <div class="actions"><button class="solid" id="regCheck">Check pasted rows</button><button class="outline" id="regOpen">Open file</button><input type="file" id="regFile" accept=".csv,.tsv" hidden></div>
    <p id="regError" class="problem" role="alert" hidden></p>
    <div class="regTry"><b>Can the school take all 60?</b><p>The booking slip says 181 tumblers. One cell went missing when the register was copied.</p>
    <button class="outline" id="regSample">Try a damaged register</button></div>
    <button class="link" id="regHeld">All cells look valid. Can you spot the wrong count?</button>
    <details><summary>Format and example rows</summary>
    <p>Use the header below in any order. Start with Ready and the new request in Sets. Add Pickup1 through Pickup3 as needed, then C1 through C8 in queue order. Each crate has one type. Enter 0 for the other and for none held. Leave unused cells blank. Times use a single day and 24-hour HH:MM. Paste values only. Use UTF-8 below 32 kB.</p><pre></pre></details>
    <a download="Register.csv" href="data:text/csv;charset=utf-8,${encodeURIComponent(registerExample)}">Download the school template</a>
    </div><div id="regReview" hidden></div></section>`,true)
  const start=el('regStart'),review=el('regReview'),error=el('regError'),paste=el('regPaste'),file=el('regFile')
  start.querySelector('pre').textContent=registerExample
  let version=0
  function problem(msg){error.hidden=false;error.textContent=msg}
  function load(text,sample=false){
    version++
    let rows
    try{rows=readRegister(text)}catch(e){problem(e.message);return}
    const original=checkRegister(rows)
    error.hidden=true;start.hidden=true;review.hidden=false
    review.innerHTML=`<div class="regTop"><b>${sample==='held'?'Clerk’s note · C4 has 9 held. Check F7.':sample?'Practice · Booking slip says 181 tumblers':'Review every row against your source'}</b><button class="link" id="regBack">Change source</button></div>
    <div role="status" id="regResult" class="regTry"></div>
    <div id="regTable" role="group" aria-label="Editable register">
    <div class="regLine regHead">${fields.map(f=>'<b>'+f+'</b>').join('')}</div></div>
    <p class="small">Cell addresses use the columns shown. Match each C row to its desk label (P for plates, T for tumblers). Check for omissions.</p>
    <button class="link" id="regOne" hidden>Two uncertain counts? Try One Check Left</button>
    <div id="regCross" hidden><button class="outline" id="regAWS">Check this queue on AWS</button>
    <p class="small" role="status" id="regAnswer"></p></div>
    <button class="solid" id="regDesk" hidden disabled>I verified every row · Start checklist →</button>
    <div id="regShared" hidden><p class="small">Synthetic shifts only. Send numeric settings to Stockholm. Anyone with the link can edit for 24 hours.</p>
    <button class="outline" id="regTeam" disabled>I verified every row · Start two desks on AWS →</button></div>
    <p class="small">Or open the planner to explore alternatives.</p>
    <label class="attest"><input id="regConfirm" type="checkbox">I verified all rows, counts and times against the source.</label>
    <button class="solid" id="regUse" disabled>Open checked plan →</button>`
    const table=el('regTable'),result=el('regResult'),confirm=el('regConfirm'),use=el('regUse')
    const cross=el('regCross'),check=el('regAWS'),answer=el('regAnswer')
    const one=el('regOne'),desk=el('regDesk')
    const team=el('regTeam'),shared=el('regShared')
    let key=null,transfer=null
    const resetCheck=()=>{key=null;transfer=null;team.disabled=true;shared.hidden=true;desk.hidden=true;desk.disabled=true;one.hidden=true;version++;cross.hidden=true;check.onclick=null}
    let plan,timer,blocked=false
    function verified(){
      desk.disabled=blocked||!key
      team.disabled=blocked||!transfer||!plan
      use.disabled=blocked||!plan||!confirm.checked
      result.classList.toggle('regVerified',!use.disabled)
      const label=result.querySelector('small')
      if(label)label.textContent=use.disabled?'Unverified estimate · Check the source':'Source checked'
    }
    function update(){
      resetCheck();blocked=false
      plan=null;use.disabled=true;confirm.checked=false
      const checked=checkRegister(rows)
      table.querySelectorAll('[aria-invalid]').forEach(x=>x.removeAttribute('aria-invalid'))
      result.classList.toggle('regBad',!!checked.issues.length)
      if(checked.issues.length){
        result.innerHTML='<b>Check '+checked.issues.length+(checked.issues.length===1?' cell':' cells')+'</b>'
        for(const issue of checked.issues){
          const field=table.querySelectorAll('input')[issue.r*7+issue.c]
          field.setAttribute('aria-invalid','true')
          const button=document.createElement('button')
          button.className='link';button.textContent=issue.msg;button.onclick=()=>field.focus();result.append(button)
        }
      }else{
        plan=checked.plan
        key=registerKey(checked)
        if(key&&location.origin==='https://main.d1y5r7za0sxewu.amplifyapp.com'){
          const r=inspect(plan,checked.order.map(n=>n-1))
          const carry=handoffPlan({p:plan,r,plan:r,when:plan.now})
          if(carry){transfer=carry.concat(r.max).join('.');shared.hidden=false}
        }
        desk.hidden=!key||!startDesk
        if(key)desk.textContent='I verified every row · Start checklist for '+checked.offer+' sets →'
        one.hidden=plan.jobs.filter(j=>j.qty>j.held).length<2
        one.onclick=()=>{
          if(!plan||blocked)return
          const body=review.closest('.inside'),slot=body.parentElement
          const saved=[...slot.childNodes],dialog=body.closest('dialog')
          const pos=dialog.scrollTop
          oneDesk(show,plan,0,sendSlip)
          const back=document.createElement('button')
          back.className='link';back.textContent='Back to register'
          back.onclick=()=>{slot.replaceChildren(...saved);dialog.scrollTop=pos;one.focus({preventScroll:true})}
          slot.querySelector('.ocNav').append(back)
        }
        if(location.origin==='https://main.d1y5r7za0sxewu.amplifyapp.com'){
          cross.hidden=false;check.disabled=false
          answer.textContent='Optional. Send only counts, times, item types and queue positions to Stockholm for an independent calculation. No file or AI. Limited checks.'
          check.onclick=async()=>{
            const id=++version
            check.disabled=true;blocked=true;confirm.disabled=true;verified()
            answer.textContent='Checking every queue…'
            try{
              const n=await compareQueue(checked)
              if(id!==version||!answer.isConnected)return
              blocked=!n
              answer.textContent=n?'AWS agrees · '+(checked.offer===null?'Booking short':checked.offer+' sets now')+' · '+n.toLocaleString('en-US')+' orders checked. Verify the source separately.':'Results differ. Stop and review the source before opening this plan.'
            }catch{
              if(id!==version||!answer.isConnected)return
              blocked=false;check.disabled=false
              answer.textContent='AWS check unavailable. Local estimate only. Verify the source before continuing.'
            }
            confirm.disabled=blocked;verified()
          }
        }
        const say=x=>x===null?'Booking short':x+' sets now'
        const delta=revisit(original,checked)
        const changed=delta&&(delta.before!==delta.after||delta.same!==delta.after)
        result.innerHTML='<small>Unverified estimate · Check the source</small><b>'+(changed?'After correction · '+say(checked.offer):say(checked.listed)+' in row order → '+say(checked.offer)+' with planning')+'</b>'+
          (changed?'<div>First estimate: '+delta.before+'. With the corrected counts, the original queue '+(delta.same===null?'misses a booking.':'allows '+delta.same+'.')+'</div>':'')+
          (checked.order.length&&checked.offer!==null?'<div class="regMap">Register / desk · '+checked.order.map(n=>'C'+n+'/'+tag(plan,n-1)).join(' → ')+'</div>':'')
      }
      confirm.disabled=!plan;verified()
    }
    rows.forEach((row,i)=>{
      const line=document.createElement('div');line.className='regLine'
      row.forEach((v,c)=>{
        const label=document.createElement('label'),input=document.createElement('input')
        label.textContent=fields[c];input.value=v;input.maxLength=48
        input.setAttribute('aria-label',String.fromCharCode(65+c)+(i+2)+' '+fields[c])
        if(c>=2)input.inputMode='numeric'
        input.oninput=()=>{
          resetCheck();row[c]=input.value.trim();confirm.checked=false;confirm.disabled=true;use.disabled=true;plan=null
          clearTimeout(timer);result.textContent='Checking…';verified();timer=setTimeout(update,160)
        }
        label.append(input);line.append(label)
      })
      table.append(line)
    })
    confirm.onchange=verified
    team.onclick=()=>{
      if(!transfer||!plan||blocked)return
      try{
        sessionStorage.setItem('ss-start',JSON.stringify([transfer,Date.now()]))
      }catch{ /* The team page offers manual start without storage. */ }
      location.assign('team.html#plan='+transfer)
    }
    desk.onclick=()=>{if(key&&plan&&!blocked)startDesk(key)}
    use.onclick=()=>{if(plan&&!blocked&&confirm.checked)commit(plan)}
    el('regBack').onclick=()=>{resetCheck();clearTimeout(timer);review.hidden=true;start.hidden=false;paste.focus()}
    update();review.closest('dialog').scrollTop=0
    const focus=table.querySelector('[aria-invalid]')||(sample==='held'?table.querySelector('[aria-label="F7 Held"]'):el('regBack'))
    focus.focus({preventScroll:true})
  }
  el('regHeld').onclick=()=>load(heldExample,'held')
  if(challenge)load(heldExample,'held')
  el('regSample').onclick=()=>load(registerExample.replace('180,180','180,'),true)
  el('regCheck').onclick=()=>load(paste.value)
  el('regOpen').onclick=()=>file.click()
  paste.oninput=()=>{
    const id=++version
    error.hidden=true
    if(paste.value.trim().split('\n').length>=3)setTimeout(()=>{
      if(id===version&&paste.isConnected&&!start.hidden){
        try{readRegister(paste.value)}catch{return}
        load(paste.value)
      }
    },250)
  }
  file.onchange=async()=>{
    const f=file.files[0];file.value=''
    if(!f)return
    const id=++version
    if(f.size>32000||!/[.](csv|tsv)$/i.test(f.name))return problem('Use CSV or TSV under 32 kB, or paste the cells.')
    try{const text=await f.text();if(id===version&&file.isConnected){paste.value=text;load(text)}}catch{if(id===version)problem('Cannot read this file. Paste the cells instead.')}
  }
}
