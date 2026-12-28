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
  check(values.slice(2,7).join() === '930,890,20,840,60', 'Use the 14:00 study schedule.')
  const formula=(k,f)=>{s[k]={t:'n',f}}
  put('J2',0)
  put('L2',0) // refusal lock, replacing the template's unused fit indicator
  for(const c of 'ABCDEFG')put(c+14,0)
  // Existing D5:D7 are completion minutes for the first 1, 2 or 3 crate
  // pairs. E5:E7 count those that finish by the current commitment.
  for (const [k,v] of Object.entries({
    H4:'Need', I4:'Short', J4:'Earliest', K4:'Offer',
    K19:'Delay', L19:'Consent', I22:'Next ETA', J22:'Next due'
  })) s[k] = {t:'s',v}
  formula('H5','MAX(0,B2+B10+B11+H10+H11-A2)')
  formula('I5','MAX(0,H5-G2*SUM(E5:E7))')
  formula('J5','IF(H5<=G2,D5,IF(H5<=2*G2,D6,IF(H5<=3*G2,D7,0)))')
  formula('K5','IF(I5>0,IF(J5<=1020,J5,0),0)')

  // Reuse the template's issue, reduction, stale and next-row machinery.
  // Narrow cancellation to complete release of independently rechecked pairs.
  formula('K20','IF(F14=0,IF(E14>D2,IF(E14<=960,0,7),7),7)')
  formula('L20','IF(F14=1,IF(K5>0,IF(E14=K5,0,7),7),7)')
  formula('M20','IF(C14=1,A20,IF(C14=2,B20,IF(C14=14,IF(I5>0,IF(L2=0,IF(E14=C2,0,7),7),7),7)))')
  formula('J20','IF(J2>=64,7,IF(C14=12,K20,IF(C14=13,IF(L2=0,L20,7),'+
    'IF(C14=3,IF(MAX(I5,E14,F14)=0,C20,7),'+
    'IF(C14=8,IF(E14=0,IF(F14=B17,E20,7),7),M20)))))')
  formula('I23','IF(F20=0,IF(C14=12,E14,D2),D2)')
  formula('J23','IF(F20=0,IF(C14=13,E14,C2),C2)')
  formula('K23','IF(F20=0,IF(C14=14,1,L2),L2)')
  calc(wb)
  const shift=randomUUID(),log=[]
  function view(status='read'){
    const [rev,eta,due,reserved,plates,cups,issued,held,short,next,locked,available]=
      'J2 D2 C2 B10 C10 D10 E10 H10 I5 K5 L2 I2'.split(' ').map(get)
    return {shift,status,values,rev,eta,due,reserved,plates,cups,issued,held,short,next,locked,available,log:[...log]}
  }
  function apply({shift:key,rev,op,a=0,b=0}){
    check(key===shift && count(rev) && [1,2,3,8,12,13,14].includes(op) && count(a) && count(b))
    const prev=view()
    if(rev!==prev.rev)return view('stale')
    if((op===1&&(prev.log.some(x=>x.op===8)||prev.short||b))||
      (op===14&&b))return view('blocked')
    ;[rev,op,0,a,b,0].forEach((v,i)=>put('BCDEFG'[i]+14,v))
    calc(wb)
    if(get('F20')!==0)return view('blocked')
    const keys=['J2','D2','C2','L2',...Array.from('BCDEFGH',c=>c+10)]
    const next=['G20','I23','J23','K23',...Array.from('BCDEFGH',c=>c+23)].map(get)
    keys.forEach((k,i)=>put(k,next[i]))
    calc(wb)
    const {short,next:offer}=view()
    log.push({op,a,b,short,offer})
    return view('ok')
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
      if(req.method==='GET' && ['/'].includes(req.url)) {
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

const page=fs.readFileSync(path.join(__dirname,'book.html'),'utf8')
async function test(){
 const assert=require('node:assert/strict')
 new Function(page.split('<script>')[1].split('</script>')[0])
 const csv=i=>fs.readFileSync(path.join(__dirname,'../start/'+i+'.csv'),'utf8')
 for(const [input,q,gap] of [[csv(1),60,0],[csv(2),50,10],[csv(1).replace('120,120,60','166,166,46').replace('180,180','240,240'),46,14]]){
  for(const yes of [true,false]){
   const app=server()
   await new Promise(resolve=>app.listen(0,host,resolve))
   const base='http://'+host+':'+app.address().port+'/'
   try{
    async function send(url,data){
     const res=await fetch(base+url,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
     assert.equal(res.status,200)
     return res.json()
    }
    assert.equal((await send('preview',{csv:input})).available,q)
    assert.equal(await send('state'),null)
    let s=await send('open',{csv:input})
    const act=async(op,a,b,status='ok',rev=s.rev)=>{
     s=await send('action',{shift:s.shift,rev,op,a,b})
     assert.equal(s.status,status)
     return s
    }
    await act(1,q)
    await act(2,q,q)
    await act(12,891)
    assert.deepEqual([s.short,s.next],[60,931])
    await act(3,0,0,'blocked')
    await act(14,930,0,'stale',2)
    if(yes){
     await act(13,931,1)
     await act(3)
     assert.deepEqual([s.issued,s.due,s.short],[q,931,0])
    }else{
     await act(14,930)
     assert.equal((await send('state')).locked,1)
     await act(13,931,1,'blocked')
     await act(8,0,q-1,'blocked')
     await act(8,0,q)
     assert.deepEqual([s.reserved,s.issued,s.due,s.short,s.held],[0,0,930,gap,0])
    }
    assert.deepEqual(await send('state'),{...s,status:'read',rev:5})
   }finally{app.close()}
  }
 }
 console.log('PASS: three clean registers, both outcomes, stale, shortage, count, refusal and handover checks')
}
if(process.argv[2]==='--test')test().catch(e=>{console.error(e);process.exitCode=1})
else{
 const port=Number(process.argv[2])
 check(Number.isInteger(port)&&port>0&&port<=65535,'Use node book.cjs PORT')
 server().listen(port,host,()=>console.log('http://'+host+':'+port+'/'))
}
