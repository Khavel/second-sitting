// Run from this directory. The two conditions differ only in decision support.
const x=require('xlsx'),calc=require('xlsx-calc'),fs=require('node:fs')
const cases=require('./cases.json')
const packets={K:[1,6,9],L:[2,7,12],M:[3,8,11],N:[4,5,10],R:[10,8,1],S:[12,3,6],T:[11,4,7],U:[9,2,5]}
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
async function run(){
 const [packet,no,changes='-',...seqs]=process.argv.slice(2)
 if(packet==='--example'){x.writeFile(book(cases[4].csv.split('\n').map(l=>l.split(',')),'1234567').wb,'Register.xlsx');return}
 if(!Object.hasOwn(packets,packet))throw Error('Packet required')
 const desk='RSTU'.includes(packet)
 if(!no){
   console.log(desk?'Tool: register validation and planning':'Tool: recalculating formula sheet. Times in minutes from 13:00 in the output.')
   return packets[packet].forEach((id,j)=>console.log('Case',j+1,'\n'+cases[id-1].csv+'\nClerk:',cases[id-1].note))
 }
 const id=packets[packet][+no-1]
 if(!id)throw Error('Use local case 1 to 3')
 const rows=cases[id-1].csv.split('\n').map(l=>l.split(','))
 if(changes!=='-')for(const s of changes.split(',')){
   const m=/^([B-G])(10|[2-9])=([0-9:]+)$/.exec(s)
   if(!m)throw Error('Use e.g. B4=13:21,D5=20 or -')
   rows[+m[2]-1][m[1].charCodeAt(0)-65]=m[3]
 }
 const event={packet,case:+no,id,changes}
 if(desk){
   if(seqs.length)throw Error('The imported register chooses the order.')
   const {readRegister,checkRegister}=await import('../../src/register.mjs')
   const checked=checkRegister(readRegister(rows.map(r=>r.join(',')).join('\n')))
   event.result=checked.issues.length?checked.issues.map(x=>x.msg):[{order:checked.order.join(''),offer:checked.offer??'HOLD'}]
 }else{
   event.result=(seqs.length?seqs:['1234567']).map(seq=>{
     if(!/^[1-7]{7}$/.test(seq)||new Set(seq).size!==7)throw Error('Use each crate once')
     return book(rows,seq).result
   })
 }
 console.log(JSON.stringify(event))
 if(process.env.REGISTER_RECORD==='yes')fs.appendFileSync('calls-'+packet+'.jsonl',JSON.stringify(event)+'\n')
}
run().catch(e=>{console.error(e.message);process.exitCode=1})
