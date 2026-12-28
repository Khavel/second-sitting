import {parseClock,validatePlan} from './model.mjs'

export const scanEndpoint='https://cpk4lykdfwm2bwvn27kh4aoply0oylii.lambda-url.eu-north-1.on.aws/scan'
export const sampleSheet={now:'14:00',plates:120,tumblers:120,request:60,pickups:[['15:30',180,180]],
  crates:[...'PPPTTTP'].map(k=>[k,60,0,k==='P'?'14:00':'14:50',20])}

export function scanDraft(x){
  const valid=(v,min=0,max=9999)=>Number.isInteger(v)&&v>=min&&v<=max?v:''
  const time=t=>typeof t==='string'&&Number.isInteger(parseClock(t))?t:''
  const rows=(r,lo,hi,n)=>{
    if(!Array.isArray(r)||r.length<lo||r.length>hi||r.some(row=>!Array.isArray(row)||row.length!==n))throw Error('Missing rows. Check the original sheet or enter it by hand.')
    return r
  }
  return {now:time(x.now),plates:valid(x.plates),tumblers:valid(x.tumblers),request:valid(x.request,1),
    pickups:rows(x.pickups,1,3,3).map(([t,a,b])=>[time(t),valid(a),valid(b)]),
    crates:rows(x.crates,0,8,5).map(([k,n,h,t,d])=>[k==='P'||k==='T'?k:'',valid(n,1),valid(h),time(t),valid(d,1,90)])}
}
export function reviewedPlan(x){
  const d=scanDraft(x)
  if([d.now,d.plates,d.tumblers,d.request,...d.pickups.flat(),...d.crates.flat()].includes(''))throw Error('Check every blank field against the sheet.')
  return validatePlan({v:1,kind:'sets',now:parseClock(d.now),a:d.plates,b:d.tumblers,qty:d.request,need:'pair',
    orders:d.pickups.map(([t,a,b])=>({time:parseClock(t),a,b})),
    jobs:d.crates.map(([k,qty,held,t,mins])=>({type:k==='P'?'a':'b',qty,held,at:parseClock(t),mins}))})
}

function samplePaper(canvas){
  canvas.width=1000;canvas.height=1050
  const c=canvas.getContext('2d')
  c.fillStyle='#fffcf2';c.fillRect(0,0,1000,1050)
  c.fillStyle='#152655';c.font='bold 46px Georgia';c.fillText('School lunch   /   Shift sheet',52,80)
  function line(y,vals,xs,title=false){
    c.fillStyle=title?'#e4e9f2':'#ede7d7';c.fillRect(40,y-42,920,title?58:2)
    c.font=title?'bold 27px Arial':'34px monospace';c.fillStyle='#162952'
    vals.forEach((v,i)=>c.fillText(v,xs[i],y))
  }
  const a=[55,255,485,735],b=[55,320,500,630,817]
  line(158,['Request time','Ready plates','Ready tumblers','New sets'],a,true)
  line(230,['14:00','120','120','60'],a)
  line(310,['Booked pickup','Plates','Tumblers'],[55,465,735],true)
  line(378,['15:30','180','180'],[55,465,735])
  line(466,['Return crates','Count','Held','Arrival','Minutes'],b,true)
  sampleSheet.crates.forEach(([k,n,h,t,d],i)=>line(535+68*i,[k==='P'?'Plates':'Tumblers',n,h,t,d],b))
  c.fillStyle='#9f3c24';c.font='bold 24px Arial';c.fillText('SIMULATION     /     1 SET = 1 PLATE + 1 TUMBLER',52,1012)
}

export function openScan(show,commit,manual){
  const local=location.origin==='http://127.0.0.1:3269'
  const online=local||!!scanEndpoint&&location.origin==='https://main.d1y5r7za0sxewu.amplifyapp.com'
  show('Scan My Shift',`<section class="scan">
  <p class="notice-id">Amazon Bedrock · Nova 2 Lite</p>
  <p>Turn a shift sheet into a plan. Check the counts before the planner makes a recommendation.</p>
  <div class="scanGrid"><div class="scanPhoto"><canvas id="paper" role="img" aria-label="Shift sheet preview"></canvas>
  <div class="actions"><button type="button" class="outline" id="photoPick">Choose photo</button><button type="button" class="link" id="paperReset">Use sample</button></div>
  <input id="photoFile" type="file" hidden accept="image/jpeg,image/png,image/webp">
  <p class="small" id="photoType">Sample · School lunch</p></div>
  <div><div id="scanStart">
  <h3>Read the sample sheet</h3>
  <p>${online?'Try the school pickup or choose a cropped photo of your own sheet. Include the shelf, new sets, bookings and each crate in order.':'Try reviewing the school sheet. Change the request or a crate time to see how the decision changes.'}</p>
  <p class="small">One day · Up to 3 pickups and 8 crates. Only plate and tumbler sets. Use 24-hour times. Write a zero for any empty count.</p>
  <details class="transcribe"><summary>Copy from photo without uploading</summary>
  <div class="actions"><label>Pickups <select id="manualPickups">${[1,2,3].map(n=>'<option>'+n+'</option>').join('')}</select></label>
  <label>Crates <select id="manualCrates">${Array.from({length:9},(_,i)=>'<option>'+i+'</option>').join('')}</select></label>
  <button type="button" class="outline" id="manualCopy">Open blank rows</button></div></details>
  <div class="scanPrivacy">${local?'This local server uses your own AWS account and may cost credits. Send only a cropped sheet without personal details to Bedrock in the EU.':online?'If Bedrock reaches its quota, try the offline sample or copy from the photo. Only <b>Scan with Bedrock</b> sends the preview to AWS in the EU. Remove names, faces and contact details first. The app keeps no image or completed plan on the server. It counts calls to limit usage.':'Live scanning is unavailable in this copy. The sample walkthrough runs on this device.'}</div>
  <div class="actions">${online?'<button type="button" id="scanLive" class="solid">Scan with Bedrock →</button>':''}<button type="button" class="${online?'outline':'solid'}" id="scanDemo">Try sample offline</button></div>
  <p class="small">The offline walkthrough uses a prepared form. It makes no AI call.</p>
  </div><div id="reviewScan"></div>
  <div class="problem" id="scanIssue" role="alert" hidden></div>
  <p class="small" id="scanState" role="status"></p><button class="link" type="button" id="scanManual">Enter by hand instead</button>
  </div></div></section>`,true)
  const $=s=>document.getElementById(s)
  const canvas=$('paper'),start=$('scanStart'),review=$('reviewScan'),status=$('scanState'),issue=$('scanIssue')
  const dialog=canvas.closest('dialog')
  const active=()=>canvas.isConnected&&dialog.open
  let controller,version=0
  function reset(){
    version++;controller?.abort()
    review.replaceChildren();start.hidden=false;status.textContent='';issue.hidden=true
    if($('scanLive'))$('scanLive').disabled=false
    $('photoPick').disabled=false
  }
  function fail(msg){issue.hidden=false;issue.textContent=msg;issue.scrollIntoView({block:'nearest'})}
  function sample(){reset();samplePaper(canvas);$('photoType').textContent='Sample · School lunch';start.querySelector('h3').textContent='Read the sample sheet'}
  sample()
  $('paperReset').onclick=sample
  $('scanManual').onclick=()=>{reset();manual()}
  $('photoPick').onclick=()=>$('photoFile').click()
  dialog.addEventListener('close',()=>{version++;controller?.abort();canvas.width=0;review.replaceChildren()},{once:true})
  $('photoFile').onchange=async e=>{
    const f=e.target.files[0];e.target.value=''
    if(!f)return
    reset();const current=version
    if(!['image/jpeg','image/webp','image/png'].includes(f.type)||f.size>12000000)return fail('Choose a JPG, PNG or WebP under 12 MB.')
    try{
      $('photoPick').disabled=true
      if($('scanLive'))$('scanLive').disabled=true
      const pic=await createImageBitmap(f)
      try{
        if(current!==version||!active())return
        const scale=Math.min(1,1400/Math.max(pic.width,pic.height))
        if(Math.min(pic.width,pic.height)*scale<48)throw Error()
        canvas.width=Math.round(pic.width*scale);canvas.height=Math.round(pic.height*scale)
        const ctx=canvas.getContext('2d')
        ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(pic,0,0,canvas.width,canvas.height)
        $('photoType').textContent='Your photo · On this device'
        start.querySelector('h3').textContent='Check your photo'
      }finally{pic.close()}
    }catch{if(current===version){sample();fail('Could not open this photo. The sample is back on screen.')}}
    finally{if(current===version){$('photoPick').disabled=false;if($('scanLive'))$('scanLive').disabled=false}}
  }
  function inspect(raw,live){
    const d=scanDraft(raw)
    start.hidden=true;status.textContent='';issue.hidden=true
    const input=(key,label,v,t='number')=>`<label>${label}<input required type="${t}" name="${key}" value="${v}" ${t==='number'?'inputmode="numeric" min="0" max="9999"':''}></label>`
    const time=(key,label,v)=>input(key,label,v,'time')
    const confirm='<label class="attest"><input required type="checkbox" name="checked">I checked every row and count against the sheet.</label>'
    review.innerHTML=`<p class="notice-id">${live==='manual'?'Manual entry · On this device':live?'Bedrock draft · Check against photo':'Practice · Prepared sample'}</p>
      <h3>Review before planning</h3>
      <p class="small">Check ${d.pickups.length} pickup${d.pickups.length===1?'':'s'} and ${d.crates.length} crate${d.crates.length===1?'':'s'} for omissions. Fill blanks and fix any misreads. For missing rows use manual entry.</p>
      <form id="scanReview">
      <div class="scanRow">${time('now','Time',d.now)}${input('plates','Plates',d.plates)}${input('tumblers','Tumblers',d.tumblers)}${input('request','New sets',d.request)}</div>
      ${d.pickups.map(([t,a,b],i)=>'<div class="scanRow booked">'+time('t'+i,'Pickup '+(i+1),t)+input('a'+i,'Plates',a)+input('b'+i,'Tumblers',b)+'</div>').join('')}
      ${d.crates.map(([k,n,h,t,m],i)=>`<div class="scanRow crateScan"><label>Crate ${i+1}<select name="k${i}" required><option value="">?</option><option value="P" ${k==='P'?'selected':''}>Plate</option><option value="T" ${k==='T'?'selected':''}>Tumbler</option></select></label>${input('n'+i,'Qty',n)}${input('h'+i,'Held',h)}${time('r'+i,'Arrival',t)}${input('m'+i,'Min',m)}</div>`).join('')}
      ${confirm}<button class="solid" type="submit">Check this plan →</button>
      <button class="link" type="button" id="rescan">Back to photo</button></form>`
    const form=$('scanReview')
    $('rescan').onclick=reset
    form.oninput=e=>{if(e.target.name!=='checked')form.elements.checked.checked=false}
    form.onsubmit=e=>{
      e.stopPropagation();e.preventDefault()
      if(!form.reportValidity()||!form.elements.checked.checked)return
      const value=k=>form.elements.namedItem(k).value,num=k=>form.elements.namedItem(k).valueAsNumber
      try{
        commit(reviewedPlan({now:value('now'),plates:num('plates'),tumblers:num('tumblers'),request:num('request'),
          pickups:d.pickups.map((_,i)=>[value('t'+i),num('a'+i),num('b'+i)]),
          crates:d.crates.map((_,i)=>[value('k'+i),num('n'+i),num('h'+i),value('r'+i),num('m'+i)])}))
      }catch(err){fail(err.message)}
    }
    review.querySelector('h3').scrollIntoView({block:'nearest'})
  }
  $('manualCopy').onclick=()=>{
    reset()
    const rows=(key,size)=>Array.from({length:Number($(key).value)},()=>Array(size).fill(null))
    inspect({pickups:rows('manualPickups',3),crates:rows('manualCrates',5)},'manual')
  }
  $('scanDemo').onclick=()=>{sample();inspect(sampleSheet,false)}
  if(online)$('scanLive').onclick=async()=>{
    reset()
    const current=version
    controller=new AbortController()
    const signal=controller.signal
    $('scanLive').disabled=true;status.textContent='Reading counts and times with Nova 2 Lite…'
    const pending=controller,timer=setTimeout(()=>pending.abort(),30000)
    try{
      const data=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.84))
      if(!active()||current!==version)return
      if(!data||data.size>800000)throw Error('Crop closer to the table and try again.')
      $('photoType').textContent='Sent to Bedrock · EU'
      const r=await fetch(local?'/scan':scanEndpoint,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',headers:{'Content-Type':'image/jpeg','X-Shift-Consent':'review'},body:data,signal})
      if(r.status===429){
        const {reason}=await r.json()
        throw Error(reason==='daily'?'Amazon Bedrock · Nova 2 Lite · eu-north-1 · ThrottlingException — Too many tokens per day, please wait before trying again. No counts imported. Copy from photo or try the offline sample.':reason==='bedrock'?'Amazon Bedrock is busy. Enter by hand or try later.':'Scan limit reached. Try later or enter by hand.')
      }
      if(!r.ok)throw Error(r.status===422?'No clear shift found. Check the rows and times or enter by hand.':'Bedrock unavailable. Try the offline sample or enter by hand.')
      const json=await r.json()
      if(current===version&&active())inspect(json,true)
    }catch(err){if(current===version&&active()){status.textContent='';fail(err instanceof TypeError||signal.aborted?'No scan result. Try manual entry or the offline sample.':err.message)}}
    finally{clearTimeout(timer);if(current===version&&active())$('scanLive').disabled=false}
  }
}
