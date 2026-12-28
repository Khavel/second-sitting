// Sensitivity check. Give the sheet two extra calculated columns in memory.
const fs=require('node:fs'),path=require('node:path')
const X=require('xlsx'),calc=require('xlsx-calc')
const cases=JSON.parse(fs.readFileSync(path.join(__dirname,'cases.json')))
const shifts=require('../release/sheet.cjs')(cases)
const template=fs.readFileSync(path.join(__dirname,'../release/Prepared.xlsx'))
const order=JSON.parse(fs.readFileSync(path.join(__dirname,'order.json')))
const results=Object.fromEntries(fs.readFileSync(path.join(__dirname,'results.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(l=>{
 const row=l.split(',')
 return [row[0],row.slice(7,9).map(Number)]
}))
let total=0
for(const [id,[arm,pair]] of Object.entries(order)){
 if(arm!=='sheet')continue
 const wb=X.read(template,{type:'buffer'}),s=wb.Sheets.Shift
 const c=cases[pair-1],r=shifts[pair-1].at(-1)
 for(const i of [0,1]){
  const n=10+i
  ;[...r.desks[i],r.held[i]].forEach((v,j)=>s['BCDEFGH'[j]+n]={t:'n',v})
  s['I'+n]={t:'n',f:'IF(E'+n+'>0,E'+n+'-F'+n+',B'+n+'-C'+n+')'}
  s['J'+n]={t:'n',f:'IF(E'+n+'>0,E'+n+'-G'+n+',B'+n+'-D'+n+')'}
 }
 calc(wb)
 for(const [j,col] of ['I','J'].entries()){
  if(s[col+(10+c.desk)].v!==results[id][j])throw Error(id)
  total++
 }
}
if(total!==48)throw Error('Missing outputs')
console.log('Additional formula cells matching the reference:',total,'of 48')
