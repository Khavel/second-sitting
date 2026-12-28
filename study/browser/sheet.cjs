// Prepared workbook. The same Excel formulas used for the raw-record study.
const X=require('xlsx'),calc=require('xlsx-calc'),{book}=require('../raw/run.cjs'),path=require('node:path')
const template=path.join(__dirname,'Prepared.xlsx')
if(require.main===module){
 const rows=[[],['Ready','13:00',0,0,1],['Pickup1','14:00',0,0],...Array.from({length:7},()=>['','13:00',1,0,'',0,1])]
 const {wb}=book(rows,'1234567'),s=wb.Sheets.Register
 s.O1={t:'s',v:'Start (minutes)'};s['!ref']='A1:O11'
 s.D5.f='MAX(O2,B5)'
 for(const k in s)if(s[k].f)delete s[k].v
 for(const c of 'ABCDEF')delete s[c+2]
 for(let i=5;i<=11;i++)for(const c of 'JKLMN')delete s[c+i]
 X.writeFile(wb,template)
}
const minutes=s=>{if(!/^\d\d:\d\d$/.test(s))throw Error('Use HH:MM');return +s.slice(0,2)*60 + +s.slice(-2)}
function evaluate(rows,order,restart){
 if(rows.length!==9||!/^[1-7]{7}$/.test(order)||new Set(order).size!==7)throw Error('Use each crate once')
 let wb=X.readFile(template,{sheetStubs:true}),s=wb.Sheets.Register
 const put=(k,v)=>{if(!/^\d+$/.test(String(v)))throw Error('Missing number at '+k);s[k]={t:'n',v:+v}}
 const [a,b]=rows
 const [at,p,t]=restart||a.slice(1,4)
 ;[p,t,restart?0:a[4],minutes(b[1]),b[2],b[3]].forEach((v,i)=>put('ABCDEF'[i]+2,v))
 put('O2',minutes(at))
 for(let i=0;i<7;i++){
  const r=rows[i+2]
  put('A'+(i+5),order[i])
  ;[minutes(r[1]),r[6],r[2],r[3],r[5]].forEach((v,j)=>put('JKLMN'[j]+(i+5),v))
 }
 calc(wb)
 const get=k=>{if(!Number.isFinite(s[k]?.v))throw Error('Uncalculated '+k);return s[k].v}
 const grid=Array.from(order,(_,i)=>Array.from('ABCDEFG',c=>get(c+(5+i))))
 return {order,grid,p:get('G2'),t:get('H2'),offer:get('I2')}
}
module.exports=evaluate
