// Actual spreadsheet formulas, evaluated in memory. All times are minutes from restart.
const XLSX=require('xlsx'),calc=require('xlsx-calc'),fs=require('node:fs'),path=require('node:path')
const cases=require('./shifts.json'),packets=require('./allocation.json')
const name=(c,i)=>Object.keys(c.jobs)[i-1]
function book(c,seq='1234567'){
  if(!/^[1-7]{7}$/.test(seq)||new Set(seq).size!==7)throw Error('Use 1 through 7 once each.')
  const [a,b]=c.count
  const rows=[
    ['Shift desk','Minutes after restart','Enter a permutation of 1–7 in A8:A14. Each number once.'],
    ['Due','Plates now','Tumblers now','Need each','Plates at due','Tumblers at due','Pairs spare'],
    [c.due-c.restart,a,b,c.need,{t:'n',f:'B3+SUM(F8:F14)'},{t:'n',f:'C3+SUM(G8:G14)'},{t:'n',f:'MIN(E3,F3)-D3'}],
    [],['Candidate order','','','','','','','','Crate data'],
    [],['Row ID','Ready','Minutes','Start','Finish','Plates in time','Tumblers in time','','ID','Crate','Ready','Minutes','Plates','Tumblers']]
  for(let i=0;i<7;i++){
    const id=name(c,i+1),[qty,mins,at]=c.jobs[id],k=i+8
    const f=s=>({t:'n',f:s})
    const pick=col=>[6,5,4,3,2,1].reduce((s,n)=>'IF(A'+k+'='+n+','+col+(7+n)+','+s+')',col+'14')
    rows.push([Number(seq[i]),f(pick('K')),f(pick('L')),f('MAX('+(i?'E'+(k-1):'0')+',B'+k+')'),f('D'+k+'+C'+k),f('IF(E'+k+'<=A3,'+pick('M')+',0)'),f('IF(E'+k+'<=A3,'+pick('N')+',0)'),null,i+1,id,at-c.restart,mins,id[0]==='P'?qty:0,id[0]==='T'?qty:0])
  }
  rows.push([],['Use each ID exactly once. Negative ready time means already here. A negative margin means this order fails.'])
  const sheet=XLSX.utils.aoa_to_sheet(rows),wb=XLSX.utils.book_new()
  sheet['!cols']=[15,21,17,14,16,19,21,4,11,12,12,12,12,12].map(wch=>({wch}))
  XLSX.utils.book_append_sheet(wb,sheet,'Order')
  calc(wb)
  const v=k=>sheet[k].v
  const values=[v('E3'),v('F3'),v('G3'),...Array.from({length:7},(_,i)=>v('E'+(8+i)))]
  if(!values.every(Number.isFinite))throw Error('Calculation failed')
  return {wb,values}
}
function run(c,seq){
  const [a,b,g,...times]=book(c,seq).values
  return {a,b,text:seq+' | finishes +'+times.join(' +')+' | at due: '+a+' plates, '+b+' tumblers | margin '+g}
}
async function generate(){
  const {aid}=await import('../scripts/takeover-aid.mjs')
  const dir=process.cwd()
  const master=XLSX.utils.book_new()
  for(const [i,c] of cases.entries())XLSX.utils.book_append_sheet(master,book(c).wb.Sheets.Order,'Shift '+(i+1))
  XLSX.writeFile(master,path.join(dir,'Orders.xlsx'))
  for(const [p,config] of Object.entries(packets)){
    const lines=['One station. Ready and finish times in minutes relative to restart (0). Negative ready means already here. Each crate releases its whole quantity at finish. Stock below already excludes the previous pickup. A pair needs one plate and one tumbler. No extras, changed deadlines, or partial crates.']
    for(const [i,k] of config.cases.entries()){
      const c=cases[k],due=c.due-c.restart
      lines.push('',(i+1)+'. Restart '+Math.floor(c.restart/60)+':'+String(c.restart%60).padStart(2,'0')+'. After recount: '+c.count[0]+' plates and '+c.count[1]+' tumblers. Need '+c.need+' pairs at +'+due+'.','ID crate pieces ready duration')
      Object.entries(c.jobs).forEach(([id,[n,d,t]],j)=>lines.push([j+1,id,n,t-c.restart,d].join(' ')))
      lines.push('Initial sheet: '+run(c,'1234567').text)
      if(config.aid)lines.push('Decision support:',...aid(c))
    }
    fs.writeFileSync(path.join(dir,p+'.txt'),lines.join('\n')+'\n')
  }
}
const [packet,...args]=process.argv.slice(2)
if(packet==='--prepare')generate().catch(e=>{console.error(e);process.exitCode=1})
else if(packet==='--check'){
  let n=0
  for(const c of cases)for(const seq of ['1234567','7654321','2461357','3471256']){
    const {a,b}=run(c,seq)
    let [x,y]=c.count,t=c.restart
    for(const i of seq){
      const id=name(c,i),[qty,d,r]=c.jobs[id]
      t=Math.max(t,r)+d
      if(t<=c.due)id.startsWith('P')?x+=qty:y+=qty
    }
    if(x!==a||y!==b)throw Error(seq)
    n++
  }
  console.log(n+' verified sheet results')
}else{
  const pathOut=path.join(process.cwd(),packet+'.csv')
  if(!Object.hasOwn(packets,packet)||!args.length||args.length%2)throw Error('Use packet ID followed by task/order pairs')
  for(let j=0;j<args.length;j+=2){
    const task=args[j],seq=args[j+1]
    if(!/^[123]$/.test(task))throw Error('Choose a task 1–3.')
    const {a,b,text}=run(cases[packets[packet].cases[Number(task)-1]],seq)
    fs.appendFileSync(pathOut,[packet,task,seq,a,b].join(',')+'\n')
    console.log(task,text)
  }
}
