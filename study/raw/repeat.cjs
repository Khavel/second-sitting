const x=require('xlsx'),calc=require('xlsx-calc'),fs=require('node:fs')
function minutes(t){const [h,m]=t.split(':').map(Number);return h*60+m}
function book(rows,seq){
  const f=s=>({t:'n',f:s})
  const a=rows[1],b=rows[2]
  const data=[['Ready P','Ready T','Requested','Due (min)','Owe P','Owe T','P at due','T at due','Offer (-1 = HOLD)'],
    [+a[2],+a[3],+a[4],minutes(b[1]),+b[2],+b[3],f('A2+SUM(F5:F11)'),f('B2+SUM(G5:G11)'),f('MAX(-1,MIN(C2,A2,B2,G2-E2,H2-F2))')],
    [],['Queue ID','Arrival','Minutes','Start','Finish','P in','T in','','Crate','Arrival','Minutes','Plates','Tumblers','Held']]
  for(let i=0;i<7;i++){
    const r=rows[3+i],k=i+5
    const pick=c=>[6,5,4,3,2,1].reduce((s,n)=>'IF(A'+k+'='+n+','+c+(4+n)+','+s+')',c+'11')
    data.push([+seq[i],f(pick('J')),f(pick('K')),f('MAX('+(i?'E'+(k-1):minutes(a[1]))+',B'+k+')'),f('D'+k+'+C'+k),...['L','M'].map(c=>f('IF(E'+k+'<=D2,MAX(0,'+pick(c)+'-'+pick('N')+'),0)')),null,i+1,minutes(r[1]),+r[6],+r[2],+r[3],+r[5]])
  }
  const sheet=x.utils.aoa_to_sheet(data),wb=x.utils.book_new()
  sheet['!cols']=Array(14).fill({wch:17})
  x.utils.book_append_sheet(wb,sheet,'Register')
  calc(wb)
  const v=k=>sheet[k].v
  const offer=v('I2')
  if(!Number.isFinite(offer))throw Error('Missing input')
  return {wb,result:{order:seq,offer:offer<0?'HOLD':offer,plates:v('G2'),tumblers:v('H2'),finishes:seq.split('').map((_,i)=>v('E'+(5+i))-780)}}
}

const path=require('node:path')
const file=f=>path.join(__dirname,f)
function rowsFor(raw){
 const [clock,a,b,n,due,p,t,...jobs]=raw.split(',')
 if(jobs.length!==7)throw Error('Use 7 opening fields followed by 7 crate groups')
 const rows=[['Row','Time','Plates','Tumblers','Sets','Held','Minutes'],['Ready',clock,a,b,n,'',''],['Pickup1',due,p,t,'','','']]
 jobs.forEach((s,i)=>{
  const [at,k,q,h,m]=s.split('/')
  if(!['P','T'].includes(k)||!/^\d\d:\d\d$/.test(at)||![q,h,m].every(v=>/^\d+$/.test(v)))throw Error('Use HH:MM/P/gross/held/minutes for each crate')
  rows.push(['C'+(i+1),at,k==='P'?q:'0',k==='T'?q:'0','',h,m])
 })
 return rows
}
function orders(s){
 const seqs=s.split(',')
 if(seqs.some(x=>!/^[1-7]{7}$/.test(x)||new Set(x).size!==7))throw Error('Use each digit 1 to 7 once')
 return seqs
}
async function calcFor(label,id,input,seq,pass){
 const sheet='ABCJKL'.includes(label)
 const {checkRegister}=await import('../../src/register.mjs')
 if(!pass){
  const rows=rowsFor(input)
  if(sheet)return orders(seq||'1234567').map(q=>book(rows,q).result)
  const c=checkRegister(rows.slice(1))
  return c.issues.length?c.issues.map(x=>x.msg):[{order:c.order.join(''),offer:c.offer??'HOLD'}]
 }
 const [at,a,b]=input.split(','),rows=rowsFor(pass.raw)
 if(!/^\d\d:\d\d,\d+,\d+$/.test(input))throw Error('Use HH:MM,plates,tumblers')
 if(sheet){
  rows[1]=['Ready',at,a,b,1,'','']
  return orders(seq||pass.order).map(q=>{
   const r=book(rows,q).result
   return {order:q,plates:r.plates,tumblers:r.tumblers,finishes:r.finishes,fits:r.offer!=='HOLD'}
  })
 }
 const {receiveShift}=await import('../../src/checkpoint.mjs')
 const {recover}=await import('../../src/recovery.mjs')
 const {manifest,done}=receiveShift(pass.token)
 const r=recover(manifest,done,{kind:'shelf',at:minutes(at),a:+a,b:+b})
 if(!r.onTime||r.onTime.backup.a||r.onTime.backup.b)return [{action:'HOLD'}]
 const d=manifest.p.orders[0].time
 return [r.onTime,r.early].filter(Boolean).map(p=>({order:p.steps.map(s=>s.id+1).join(''),plates:+a+p.steps.reduce((n,x)=>n+(x.time<=d?x.a:0),0),tumblers:+b+p.steps.reduce((n,x)=>n+(x.time<=d?x.b:0),0),fits:true}))
}
async function run(){
 const [label,num,entry,seq]=process.argv.slice(2),id=Number(num)
 if(!/^[J-O]$/.test(label)||!Number.isInteger(id)||id<1||id>12)throw Error('Packet and shift required')
 const dest=file('repeat-'+label+'.jsonl')
 let input=entry
 if(entry==='reuse')input=fs.readFileSync(dest,'utf8').trim().split('\n').map(s=>JSON.parse(s)).filter(r=>id===r.id).at(-1)?.input
 const pass=label>='J'?JSON.parse(fs.readFileSync(file('handover.json')))[label][id]:null
 const result=await calcFor(label,id,input,seq,pass)
 const event={label,id,input,seq:seq||'',result}
 fs.appendFileSync(dest,JSON.stringify(event)+'\n')
 console.log(JSON.stringify({id,result}))
}
module.exports={book,rowsFor,calcFor}
if(require.main===module)run().catch(e=>{console.error(e.message);process.exitCode=1})
