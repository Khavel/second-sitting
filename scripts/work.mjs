// Run from the repository with Node 20+. --write refreshes the published audit.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {expandBatches} from '../src/batches.mjs'
import {hh,tag} from '../src/model.mjs'
import {displayPlan,lookup} from '../src/view.mjs'
import {unpackDesk,countDesk} from '../src/handoff.mjs'
import {receiveShift,carryShift} from '../src/checkpoint.mjs'
import {recover,revise} from '../src/recovery.mjs'

const file=n=>new URL('../evidence/'+n,import.meta.url)
const cases=JSON.parse(readFileSync(file('takeover-cases.json'),'utf8'))
assert.equal(cases.length,24)
const controls=['plan','slip','checklist','takeover','compare','confirm recount']
const results=[],audit=[]
// An independent paper ledger uses source facts and the chosen sequence only.
// Index the results by physical crate so a row can move without being rewritten.
function ledger(c,order,deadline,recount,spare=0){
  let t=c.start-10,a=c.expected[0]+c.issued-30,b=c.expected[1]+c.issued,owed=true
  const cells={},events=[]
  function pickup(key,n,time){
    a-=n;b-=n
    cells[key+'_plates']=a;cells[key+'_tumblers']=b
    events.push([time,a,b])
  }
  events.push([t,a,b])
  pickup('issue',c.issued,t)
  for(const id of ['P1',...order]){
    const [qty,mins,at]=id==='P1'?[30,10,c.start-10]:c.jobs[id]
    t=Math.max(t,at)+mins
    if(owed&&t>deadline){pickup('booking',c.need,deadline);owed=false}
    cells[id+'_finish']=hh(t)
    if(id.startsWith('P'))cells[id+'_plates']=a+=qty
    else cells[id+'_tumblers']=b+=qty
    events.push([t,a,b])
    if(id==='P1'&&recount){[a,b]=c.count;t=c.restart;events.push([t,a,b]);if(spare){b+=spare;events.push([t,a,b])}}
  }
  if(owed)pickup('booking',c.need,deadline)
  assert.ok(events.every(([,x,y])=>Math.min(x,y)>=0))
  return {cells,events}
}
function verify(m,log){
  assert.deepEqual(m.events.map(r=>[r.time,r.leftA,r.leftB]),log.events)
  for(let n=1;n<=m.events.length;n++){
    const {a,b}=countDesk(m,n)
    assert.deepEqual([a,b],log.events[n-1].slice(1))
  }
}
for(const [i,c] of cases.entries()){
  const now=c.start-10,ids=['P1',...Object.keys(c.jobs)]
  const batches=ids.map(id=>{
    const [qty,mins,at]=id==='P1'?[30,10,now]:c.jobs[id]
    return {type:id.startsWith('P')?'a':'b',count:1,at,qty,mins}
  })
  const fields={now,a:c.expected[0]+c.issued-30,b:c.expected[1]+c.issued,qty:c.issued,
    time:c.due,plates:c.need,tumblers:c.need}
  const p={v:1,kind:'sets',now,a:fields.a,b:fields.b,qty:c.issued,need:'pair',
    orders:[{time:c.due,a:c.need,b:c.need}],jobs:expandBatches(batches,now)}
  const v=displayPlan(p,lookup(p),'best')
  assert.ok(v.full);assert.deepEqual(v.plan.ids,ids.map((_,j)=>j))
  const m=unpackDesk(v.token),before=ledger(c,ids.slice(1),c.due,false)
  verify(m,before)
  const {manifest,done}=receiveShift(carryShift(m,3))
  const stock=countDesk(manifest,done)
  assert.deepEqual([stock.a,stock.b],c.expected)
  const s=recover(manifest,done,{kind:'shelf',a:c.count[0],b:c.count[1],at:c.restart})
  const later=!!s.later
  const spare=later?0:s.onTime.backup.b
  assert.equal(s.onTime.backup.a,0)
  if(spare){
    assert.equal(s.options.length,1)
    assert.equal(c.count[1]+Object.entries(c.jobs).filter(([id])=>id[0]==='T').reduce((n,[,j])=>n+j[0],0)+spare,c.need)
    assert.ok(receiveShift(carryShift(m,done,false,s.change)).paused)
  }
  const end=revise(s,later?'later':'onTime')
  const seq=end.ids.slice(1).map(j=>ids[j]),time=end.events.find(r=>r.why==='firm').time
  assert.equal(later,time>c.due)
  const after=ledger(c,seq,time,true,spare)
  verify(end,after)
  assert.deepEqual(end.events.slice(0,3),m.events.slice(0,3))
  const close=receiveShift(carryShift(end,end.events.length))
  assert.equal(close.done,end.events.length)
  const status=spare?'spares':later?'later':seq.join()!=ids.slice(1).join()?'reorder':c.expected.join()===c.count.join()?'match':'absorb'
  const setup=Object.keys(fields).length+4*batches.length
  const checks=done+end.events.length-end.floor,recount=2+Number(c.restart!==c.start)
  const common=setup+checks+recount+1
  assert.equal(checks,10)
  const keys=Object.keys(before.cells),changed=keys.filter(k=>before.cells[k]!==after.cells[k])
  const lean=k=>k.endsWith('_finish')||/^(booking|issue)_/.test(k)
  const derived=keys.length+changed.length
  const paper=common+derived,app=common+controls.length
  const leanPaper=common+keys.filter(lean).length+changed.filter(lean).length
  const hold=spare?setup+done+recount+1:0
  const row={case:i+1,status,spare,holdPaper:spare?hold+keys.length:'',holdApp:spare?hold+controls.length:'',setup,checks,recount,decision:1,initial:keys.length,rewrites:changed.length,
    derived,paper,app,formula:common,leanPaper,net:paper-app,leanNet:leanPaper-app,preFilledNet:paper-setup-app,
    confirmedTime:hh(time),minutesMoved:time-c.due,original:ids.slice(1).join(' '),accepted:seq.join(' '),
    entryMap:ids.map((x,j)=>x+'='+tag(p,j)).join(' '),closingPlates:after.events.at(-1)[1],closingTumblers:after.events.at(-1)[2]}
  results.push(row)
  for(const key of keys)audit.push({case:i+1,cell:key,planned:before.cells[key],accepted:after.cells[key],rewrite:Number(changed.includes(key))})
  if(process.argv.includes('--example')&&i===0)console.log({fields,batches,counts:c.count,restart:c.restart,row})
}
assert.deepEqual(['match','absorb','reorder','later','spares'].map(t=>results.filter(r=>r.status===t).length),[6,6,6,2,4])
for(const [name,rows] of [['work.csv',results],['work-cells.csv',audit]]){
  const csv=[Object.keys(rows[0]),...rows.map(r=>Object.values(r))].map(r=>r.join(',')).join('\n')+'\n'
  if(process.argv.includes('--write'))writeFileSync(file(name),csv)
  else assert.equal(readFileSync(file(name),'utf8').replaceAll('\r\n','\n'),csv)
}
for(const rows of [results.filter(r=>!r.spare),results]){
console.log('Complete scenarios:',rows.length)
for(const k of ['setup','checks','recount','initial','rewrites','derived','paper','app','formula','leanPaper','net','leanNet','preFilledNet','minutesMoved']){
  const a=rows.map(r=>r[k]).sort((a,b)=>a-b)
  console.log(k,'total',a.reduce((x,y)=>x+y),'min',a[0],'median',(a[a.length/2-1]+a[a.length/2])/2,'max',a.at(-1))
}
}
