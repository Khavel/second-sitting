'use strict'
// Local single-writer simulator. One isolated workbook and ID journal per shift.
// Rebuild with node sheet.cjs --prepare. Normal runs use the saved workbook.
const X = require('xlsx')
const calc = require('xlsx-calc')
const fs = require('node:fs')
const template = require('node:path').join(__dirname, 'Prepared.xlsx')
const number = v => ({ t:'n', v })
const formula = f => ({ t:'n', f })
const names = ['ok','read','offline','repeat','id_conflict','stale','hold','invalid','short']
function prepare() {
  const rows = []
  const row = (n, ...values) => { rows[n-1] = values }
  row(1,'Opening pairs','Firm pairs','Due (min)','Arrival (min)','Min per crate','Start (min)','Crate size','Safe maximum','Free pairs','Revision')
  row(2,120,180,900,870,10,840,60,formula('MAX(0,MIN(A2,A2+G2*IF(C2<F2,0-CEILING((F2-C2)/(2*E2),1),SUM(E5:E7))-B2))'),formula('MAX(0,H2-B10-B11)'),0)
  row(4,'Crate pairs','Station limit¹','Arrival limit¹','Earliest finish','Fits (1=yes)')
  // Earliest finish of k pairs is max(start + 2*k*m, arrival + k*m).
  // Four plate crates exist but only three tumbler crates can form pairs.
  for(let n=5;n<=7;n++) row(n,n-4,formula('F2+2*A'+n+'*E2'),formula('D2+A'+n+'*E2'),formula('MAX(B'+n+',C'+n+')'),formula('IF(D'+n+'<=C2,1,0)'))
  const fields = ['Reserved','Packed plates','Packed cups','Issued pairs','Back plates','Back cups']
  row(9,'Desk',...fields)
  row(10,0,0,0,0,0,0,0)
  row(11,1,0,0,0,0,0,0)
  row(13,'Request ID','Expected rev','Operation','Desk','Qty A','Qty B','ID check²')
  row(14,1,0,1,0,40,0,0)
  row(16,'Selected desk',...fields)
  row(17,formula('D14'),...Array.from('BCDEFG',c=>formula('IF(D14=0,'+c+'10,'+c+'11)')))
  row(19,'Reserve','Pack','Issue','Return','Plan edit','Decision code','Next revision')
  row(20,
    formula('IF(E14>I2,6,IF(MAX(B17,0)>0,7,IF(E14>0,0,7)))'),
    formula('IF(B17=0,7,IF(E17>0,7,IF(MAX(E14,F14)>B17,7,0)))'),
    formula('IF(B17=0,7,IF(E17>0,7,IF(MIN(C17,D17)=B17,0,8)))'),
    formula('IF(E17=0,7,IF(MAX(E14,F14)>E17,7,IF(E14<F17,7,IF(F14<G17,7,0))))'),
    formula('IF(SUM(B10:B11)>0,7,0)'),
    formula('IF(C14=7,2,IF(C14=0,1,IF(G14=1,3,IF(G14=2,4,IF(B14=J2,IF(C14=1,A20,IF(C14=2,B20,IF(C14=3,C20,IF(C14=4,D20,E20)))),5)))))'),
    formula('J2+IF(F20=0,1,0)'))
  row(22,'Next desk',...fields)
  const replacements = [[1,'E14'],[2,'E14'],[2,'F14'],[3,'B17'],[4,'E14'],[4,'F14']]
  for(let n=10;n<=11;n++) row(n+13,n-10,...replacements.map(([op,value],i)=>{
    const old = 'BCDEFG'[i]+n
    return formula('IF(F20=0,IF(D14=A'+n+',IF(C14='+op+','+value+','+old+'),'+old+'),'+old+')')
  }))
  row(26,'Next opening','Next due')
  row(27,formula('IF(F20=0,IF(C14=5,E14,A2),A2)'),formula('IF(F20=0,IF(C14=6,E14,C2),C2)'))
  row(29,'Code','Meaning','Operation','Action')
  const actions = ['Refresh','Reserve A','Pack A/B','Issue','Return A/B','Opening A','Due A','Offline']
  names.forEach((s,i)=>row(30+i,i,s,...(i<8?[i,actions[i]]:[])))
  row(40,'¹ Limits are finish times in minutes from midnight. Returned stock stays unavailable.')
  row(41,'² Script checks accepted IDs. 0 = unseen, 1 = same payload including revision, 2 = different payload.')
  row(42,'Example shift. Edit A2:E2 for a new plan. Row 14 is the request. F20 decides which changes can commit.')
  row(43,'The local writer copies rows 23–24 to 10–11, A27/B27 to A2/C2 and G20 to J2 on success, then recalculates I2.')
  const wb=X.utils.book_new(), s=X.utils.aoa_to_sheet(rows)
  s['!cols']=Array(10).fill({wch:19})
  X.utils.book_append_sheet(wb,s,'Shift')
  calc(wb)
  X.writeFile(wb,template)
}
function shift({plan,events}, bytes) {
  const wb=X.read(bytes,{type:'buffer'}), s=wb.Sheets.Shift
  const get=k=>{
    if(s[k].t!=='n'||!Number.isFinite(s[k].v)) throw Error('Bad result at '+k)
    return s[k].v
  }
  const put=(k,v)=>{s[k]=number(v)}
  plan.forEach((v,i)=>put('ABCDE'[i]+2,v))
  const journal=new Map()
  // The synchronous queue owns all access, from ID lookup through recalculation.
  // This is a scripted lock inside one process, not a shared-file lock.
  const results=[]
  for(const event of events) {
    const id=event[0], payload=JSON.stringify(event.slice(1))
    event.forEach((v,i)=>put('ABCDEF'[i]+14,v))
    put('G14',!journal.has(id)?0:journal.get(id)===payload?1:2)
    calc(wb)
    const status=names[get('F20')]
    if(!status) throw Error('Unknown decision')
    if(status==='ok') {
      for(const n of [10,11]) for(const c of 'BCDEFG') put(c+n,get(c+(n+13)))
      put('A2',get('A27'))
      put('C2',get('B27'))
      put('J2',get('G20'))
      journal.set(id,payload)
      put('G14',1)
      calc(wb)
    }
    const offline=status==='offline'
    results.push({status,rev:offline?-1:get('J2'),available:offline?-1:get('I2')})
  }
  return results
}
function run(cases) {
  const bytes=fs.readFileSync(template)
  return cases.map(c=>shift(c,bytes))
}
if(require.main===module) {
  if(process.argv[2]==='--prepare') prepare()
  else process.stdout.write(JSON.stringify(run(JSON.parse(fs.readFileSync(0,'utf8')))))
}
module.exports=run

