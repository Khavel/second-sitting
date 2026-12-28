'use strict'
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const {randomUUID} = require('node:crypto')
const X = require('xlsx')
const calc = require('xlsx-calc')
const template = fs.readFileSync(path.join(__dirname,'../release/Prepared.xlsx'))
const host = '127.0.0.1'
function check(ok, message='Invalid request.') {
  if (!ok) throw Error(message)
}
const count = n => Number.isInteger(n) && n >= 0 && n <= 9999
function parse(csv) {
  check(typeof csv==='string' && csv.length<=32000,'Paste up to 32 kB.')
  const lines=csv.replace(/^\uFEFF/,'').trimEnd().split(/\r\n?|\n/)
  const sep=['\t',',',';'].find(c=>lines[0].includes(c))
  check(sep && lines.length===10,'Include the header, Ready, Pickup1 and C1 to C7.')
  const rows=lines.map((l,i)=>{
    const cells=l.split(sep).map(x=>x.trim().replace(/^"([^"]*)"$/,'$1').trim())
    check(cells.length===7,'Expected seven cells on line '+(i+1))
    return cells
  })
  check(rows.shift().join(',').toLowerCase()==='row,time,plates,tumblers,sets,held,minutes','Check the register header and column order.')
  const [ready,pickup,...crates]=rows.map(([id,t,a,b,q,h,m],i)=>{
    const err='Check values on line '+(i+2)+'.'
    const number=x=>{check(/^\d+$/.test(x)&&count(+x),err);return +x}
    check(id.toLowerCase()===(!i?'ready':i===1?'pickup1':'c'+(i-1)),err)
    check(/^([01]?\d|2[0-3]):[0-5]\d$/.test(t),err)
    const time=60*Number(t.split(':')[0])+Number(t.slice(-2))
    a=number(a); b=number(b)
    if(i<2) {
      check(a===b && !h && !m && (!i?number(q)>0:a>0&&!q),err)
      return {time,a,q:+q}
    }
    check(!q && number(h)===0 && a+b===60 && !a!==!b && number(m)>0 && +m<=90,err)
    return {time,a,m:+m}
  })
  const cups=crates.filter(c=>!c.a), mins=crates[0].m
  check(cups.length===3 && pickup.time>=ready.time && cups[0].time>=ready.time &&
    crates.every(c=>c.m===mins && c.time===(c.a?ready.time:cups[0].time)),
    'Use four plate crates at opening, three tumbler crates together and one cycle duration. Check times.')
  return [ready.a,pickup.a,pickup.time,cups[0].time,mins,ready.time,60,ready.q]
}

function workbook(csv) {
  const values=parse(csv)
  const wb=X.read(template,{type:'buffer'}), s=wb.Sheets.Shift
  const get=k=>{
    check(s[k].t==='n' && Number.isSafeInteger(s[k].v),'Invalid worksheet result in '+k)
    return s[k].v
  }
  const put=(k,v)=>{s[k]={t:'n',v}}
  values.forEach((v,i)=>put('ABCDEFGK'[i]+2,v))
  for(const n of [10,11]) {
    s['I'+n]={t:'n',f:'IF(E'+n+'>0,E'+n+'-F'+n+',B'+n+'-C'+n+')'}
    s['J'+n]={t:'n',f:'IF(E'+n+'>0,E'+n+'-G'+n+',B'+n+'-D'+n+')'}
  }
  calc(wb)
  const shift=randomUUID(), journal=new Map()
  function view(status='read') {
    return {shift,status,values,rev:get('J2'),safe:get('H2'),free:get('I2'),
      desks:[10,11].map(n=>Array.from('BCDEIJ',c=>get(c+n)))}
  }
  function apply({id,shift:key,rev,desk,op,a,b}) {
    check(key===shift,'Shift changed. Reload this tab.')
    check(typeof id==='string' && /^[a-f0-9-]{36}$/.test(id) &&
      Number.isSafeInteger(rev) && rev>=0 && [0,1].includes(desk) &&
      [1,2,3].includes(op) && count(a) && count(b) &&
      (op===2 || b===0) && (op!==3 || a===0))
    const payload=JSON.stringify([rev,op,desk,a,b])
    const old=journal.get(id)
    const cells=[old?.index??journal.size+1,rev,op,desk,a,b,!old?0:old.payload===payload?1:2]
    cells.forEach((v,i)=>put('ABCDEFG'[i]+14,v))
    calc(wb)
    const status=['ok','read','offline','repeat','id_conflict','stale','hold','invalid','short'][get('F20')]
    check(status,'Invalid worksheet decision.')
    if(status==='ok') {
      for(const n of [10,11]) for(const c of 'BCDEFGH') put(c+n,get(c+(n+13)))
      put('J2',get('G20'))
      journal.set(id,{payload,index:cells[0]})
      put('G14',1)
      calc(wb)
    }
    return view(status)
  }
  return {view,apply}
}

function server() {
  let book
  return http.createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'")
    res.setHeader('Content-Type','application/json; charset=utf-8')
    try {
      const authority=host+':'+req.socket.localPort
      check(req.headers.host===authority,'Use the printed loopback address.')
      if(req.method==='GET' && ['/','/b'].includes(req.url)) {
        res.setHeader('Content-Type','text/html; charset=utf-8')
        return res.end(page)
      }
      if(req.method==='GET' && req.url==='/state') return res.end(JSON.stringify(book?.view()??null))
      check(req.method==='POST' && req.headers['content-type']==='application/json' &&
        (!req.headers.origin || req.headers.origin==='http://'+authority))
      let raw=''
      req.setEncoding('utf8')
      for await(const part of req){raw+=part;check(raw.length<=40000,'Register too large.')}
      const data=JSON.parse(raw)
      // No await from here until response. One owner even for concurrent tabs.
      let out
      if(req.url==='/preview'||req.url==='/open') {
        check(!book,'Already opened. Refresh to see the shared sheet.')
        const next=workbook(data.csv)
        out=next.view()
        if(req.url==='/open') book=next
      } else {
        check(req.url==='/action' && book && data)
        out=book.apply(data)
      }
      res.end(JSON.stringify(out))
    } catch(e) {res.statusCode=400;res.end(JSON.stringify({error:e.message}))}
  })
}

const page=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Shift worksheet</title>
<style>
body{background:#f1f5f4;color:#163333;font:17px/1.45 system-ui;margin:4vh auto;padding:0 16px;max-width:920px}
h1,h2,p{margin:8px 0}h2{font-size:21px}
section{padding:18px;background:white;border:1px solid #cadad4;border-radius:12px;margin:12px 0;overflow:auto}
input,textarea,button,a{font:inherit;border:1px solid #91aaa5;border-radius:7px;padding:9px;box-sizing:border-box}
button,a{display:inline-block;background:#12634e;color:white;cursor:pointer;text-decoration:none;padding:10px 16px;font-weight:600}
button:disabled{opacity:.5;cursor:default}
textarea{width:100%;font:15px/1.45 monospace;white-space:pre}
input{width:105px}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
th,td{text-align:right;border:1px solid #ccd9d5;padding:9px}th{font-size:14px}
.mine,#msg{background:#daf1e7;font-weight:600}
#msg{padding:12px;border-radius:8px}#msg.bad{background:#ffeadc;color:#772d04}
.row{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
#summary{font-size:19px}#other{margin-left:auto}
</style>
<main><div class="row"><h1 id="title">Shift worksheet</h1><a id="other" hidden style="display:none" target="_blank" rel="noopener"></a></div>
<p id="msg" role="status">Connecting…</p>
<section id="setup" hidden><label for="csv">Paste Register.csv including the header</label>
<textarea id="csv" rows="11" spellcheck="false"></textarea>
<button id="check">Check register</button> <button id="open" disabled>Confirm opening</button></section>
<section id="info" hidden><p id="summary"></p><div id="plan"></div></section>
<section id="grid" hidden><div class="row"><h2 id="rev"></h2><button id="refresh">Refresh both rows</button></div>
<p>Changes in the other tab appear on refresh or submit. An outdated submission is rejected.</p>
<table><thead><tr><th>Desk</th><th>Reserved</th><th>Packed plates</th><th>Packed tumblers</th><th>Issued</th><th>Missing plates</th><th>Missing tumblers</th></tr></thead><tbody id="rows"></tbody></table>
<p>Missing counts refer to packing until issue, then to pieces still out.</p></section>
<section id="controls" hidden><h2 id="action"></h2>
<p class="row"><label>Sets <input id="qty" type="number" min="1" max="9999"></label><button id="reserve">Reserve</button></p>
<p class="row"><label>Plates <input type="number" id="plates" min="0" max="9999"></label>
<label>Tumblers <input type="number" id="cups" min="0" max="9999"></label><button id="pack">Save packed totals</button>
<button id="issue">Issue</button></p>
Enter cumulative counts. Issue requires every reserved set to be complete.</section></main>
<script>
const $=id=>document.getElementById(id),desk=Number(location.pathname==='/b'),nameOf=i=>'AB'[i]
let state,verified,busy=false
const time=t=>[Math.floor(t/60),t%60].map(x=>String(x).padStart(2,'0')).join(':')
function note(text,bad=false){$('msg').textContent=text;$('msg').className=bad?'bad':''}
async function request(path,data){
 const r=await fetch('/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
 const result=await r.json()
 if(!r.ok)throw Error(result.error)
 return result
}
function show(s,preview=false){
 const [ready,firm,due,arrival,minutes,start,size,qty]=s.values
 $('info').hidden=false
 $('summary').textContent=s.free+' sets free · Safe maximum '+s.safe+' · Request '+qty+' · '+(qty<=s.free?'Fits':'Does not fit')
 $('plan').textContent=ready+' ready at '+time(start)+' · '+firm+' due at '+time(due)+' · 4 plate crates at opening, 3 tumbler crates at '+time(arrival)+' · '+size+' per crate · '+minutes+' min each'
 if(preview)return
 if(!state || s.shift!==state.shift)$('qty').value=qty
 state=s
 $('setup').hidden=true
 $('grid').hidden=$('controls').hidden=$('other').hidden=false
 $('other').style.display='inline-block'
 $('other').href=desk?'/':'/b'
 $('other').textContent='Open desk '+nameOf(1-desk)+' ↗'
 $('title').textContent=document.title='Shift worksheet · Desk '+nameOf(desk)
 $('rev').textContent='Revision '+s.rev
 $('rows').innerHTML=s.desks.map((row,i)=>'<tr class="'+(desk===i?'mine':'')+'"><th>'+nameOf(i)+'</th>'+row.map(n=>'<td>'+n+'</td>').join('')+'</tr>').join('')
 const [reserved,p,c,issued]=s.desks[desk]
 $('plates').value=p;$('cups').value=c
 $('action').textContent='Desk '+nameOf(desk)+(issued?' · Issued':reserved?' · Packing':' · New reservation')
 $('reserve').disabled=!!reserved
 $('pack').disabled=$('issue').disabled=!reserved||!!issued
}
async function run(fn){
 if(busy)return
 busy=true
 try{await fn()}catch(err){note(err.message+' Refresh if unsure.',true)}finally{busy=false}
}
function refresh(){run(async()=>{
 const s=await request('state')
 if(s){show(s);note('Latest rows loaded.')}
 else if(desk)note('Open the shift in desk A first, then reload this tab.',true)
 else{$('setup').hidden=false;note('Paste the register to review the opening counts.')}
})}
let timer
function preview(){
 const csv=$('csv').value
 if(busy){timer=setTimeout(preview,150);return}
 run(async()=>{
  const s=await request('preview',{csv})
  if(csv!==$('csv').value)return
  verified=csv;show(s,true);$('open').disabled=false
  note('Check all rows against your source, then confirm opening.')
 })
}
$('csv').oninput=()=>{
 clearTimeout(timer);verified=null;$('open').disabled=true;$('info').hidden=true
 if($('csv').value.trim())timer=setTimeout(preview,180)
}
$('check').onclick=()=>{clearTimeout(timer);preview()}
$('open').onclick=()=>run(async()=>{
 if(!verified || verified!==$('csv').value)return
 $('csv').readOnly=true
 try{show(await request('open',{csv:verified}));note('Opened. Open desk B before making the first reservation.')}
 finally{$('csv').readOnly=false}
})
$('refresh').onclick=refresh
function number(id){
 const input=$(id)
 if(!input.value || !input.validity.valid)throw Error('Use whole counts in range.')
 return input.valueAsNumber
}
function submit(op){run(async()=>{
 const a=op===1?number('qty'):op===2?number('plates'):0,b=op===2?number('cups'):0
 const s=await request('action',{id:crypto.randomUUID(),shift:state.shift,rev:state.rev,desk,op,a,b})
 show(s)
 const messages={ok:['','Reservation saved.','Packed totals saved.','Issued.'][op],stale:'Rejected · Your revision was out of date. Latest rows loaded. Review before retrying.',hold:'Rejected · More sets requested than free.',short:'Rejected · Packing incomplete. Check missing counts.',invalid:'Rejected · Check the reservation and quantities.'}
 note(messages[s.status]||s.status,s.status!=='ok')
})}
$('reserve').onclick=()=>submit(1)
$('pack').onclick=()=>submit(2)
$('issue').onclick=()=>submit(3)
refresh()
</script></html>`

async function test(base){
  const assert=require('node:assert/strict')
  const csv=fs.readFileSync(path.join(__dirname,'../../examples/Register.csv'),'utf8')
  async function send(route,data,code=200){
    const res=await fetch(base+route,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
    assert.equal(res.status,code)
    return res.json()
  }
  for(const path of ['/','/b']){
    const html=await (await fetch(base+path)).text()
    new Function(html.split('<script>')[1].split('</script>')[0])
  }
  await send('/preview',{csv:csv.replace('120,120','120,-1')},400)
  const altered=csv.replace('120,120,60','95,95,25').replace('15:30','16:30').replaceAll('14:00','13:50')
  assert.equal((await send('/preview',{csv:altered})).safe,95)
  assert.equal(await send('/state'),null)
  const {shift,free}=await send('/open',{csv})
  assert.equal(free,60)
  await send('/open',{csv},400)
  const event=(rev,desk,op,a=0,b=0)=>({id:randomUUID(),shift,rev,desk,op,a,b})
  const act=data=>send('/action',data)
  await send('/action',event(0,0,1,-1),400)
  const pair=[event(0,0,1,40),event(0,1,1,40)]
  const outcomes=await Promise.all(pair.map(act))
  assert.deepEqual(outcomes.map(x=>x.status).sort(),['ok','stale'])
  const i=outcomes.findIndex(x=>x.status==='ok')
  assert.equal(outcomes[1-i].free,20)
  assert.equal((await act(pair[i])).status,'repeat')
  assert.equal((await act({...pair[i],a:30})).status,'id_conflict')
  assert.equal((await act(event(1,1-i,1,30))).status,'hold')
  assert.equal((await act(event(1,1-i,1,20))).free,0)
  assert.deepEqual((await act(event(2,i,2,38,33))).desks[i],[40,38,33,0,2,7])
  assert.equal((await act(event(3,i,3))).status,'short')
  assert.equal((await act(event(3,i,2,40,40))).rev,4)
  assert.deepEqual((await act(event(4,i,3))).desks[i],[40,40,40,40,40,40])
  assert.equal((await send('/state')).rev,5)
  console.log('PASS · HTTP import, concurrent desks, stale protection, replay, capacity, shortages and issue')
}
const testing=process.argv[2]==='--test'
const port=testing?0:Number(process.argv[2]??8791)
check(testing || Number.isInteger(port)&&port>0&&port<=65535,'Use node sheet.cjs [port] or node sheet.cjs --test')
const app=server()
app.listen(port,host,async()=>{
  const base='http://'+host+':'+app.address().port
  if(!testing)return console.log('Desk A · '+base+'/   Desk B · '+base+'/b')
  try{await test(base)}finally{app.close()}
})
