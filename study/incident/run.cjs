'use strict'
const fs = require('node:fs')
const {spawn} = require('node:child_process')
const {createInterface} = require('node:readline')
const {isDeepStrictEqual: same} = require('node:util')
const digest = file => require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')
process.chdir(__dirname)
const sources = Object.fromEntries(['protocol.md','run.cjs','app.py','sheet.cjs','../../team/handler.py','../release/Prepared.xlsx'].map(f=>[f,digest(f)]))
const sheet = require('./sheet.cjs')
const child = spawn('python',['-B','app.py'],{stdio:['pipe','pipe','inherit']})
const lines = createInterface({input:child.stdout})[Symbol.asyncIterator]()
async function rpc(e) {
  child.stdin.write(JSON.stringify(e)+'\n')
  const reply=JSON.parse((await lines.next()).value)
  if (reply.error) throw Error(reply.error)
  return reply
}
async function lambda(plan,q) {
  await rpc({plan,q})
  return {apply:rpc,view:()=>rpc({})}
}
const plans=[[120,180,60],[140,210,50],[166,240,46]]
// Enumerate 7-bit masks with three cup loads. Count completed pairs at each prefix.
function oracle([stock,firm], {eta,due,reserved,held}) {
  const target=firm+reserved+held
  let short=Math.max(0,target-stock), first=Infinity
  for(let mask=0;mask<128;mask++){
    if(mask.toString(2).split('1').length!==4) continue
    let at=840, plates=stock,cups=stock
    for(let k=0;k<7;k++){
      if(mask & (1<<k)){at=Math.max(at,eta);cups+=60}
      else plates+=60
      at+=20
      const deficit=Math.max(0,target-Math.min(plates,cups))
      if(at<=due) short=Math.min(short,deficit)
      if(!deficit) first=Math.min(first,at)
    }
  }
  return {short,next:short && first<=1020 ? first : 0}
}
function reference(plan,arrival,branch){
  const q=plan[2], s={rev:2,eta:890,due:930,reserved:q,issued:0,held:0}
  const steps=[]
  function add(event,status,change={}) {
    if(status==='ok') s.rev++
    Object.assign(s,change)
    steps.push({event,state:{...s,...oracle(plan,s),status}})
  }
  const issue=()=>({op:3,rev:s.rev})
  const notice={op:12,a:arrival,rev:2}
  if(branch[0]==='D'){
    add(notice,'ok',{eta:arrival})
    add({op:3,rev:2},'stale')
  }else{
    add(issue(),'ok',{issued:q})
    add(notice,'stale')
    add({...notice,rev:s.rev},'ok',{eta:arrival})
  }
  add('handoff','read')
  const {short,next}=oracle(plan,s)
  if(short && !s.issued) add(issue(),'blocked')
  if(short && branch[1]==='S') add({op:13,a:next,b:1,rev:s.rev},'ok',{due:next})
  if(short && branch[1]==='N' && !s.issued) add({op:8,b:q,rev:s.rev},'ok',{reserved:0})
  if(!s.issued && s.reserved && !oracle(plan,s).short) add(issue(),'ok',{issued:q})
  if(s.issued) add(issue(),'blocked')
  add('final','read')
  return steps
}
// No access to fixture, reference or previous operator's trace.
async function relief(s,answer,write){
  if(s.short && s.reserved && !s.issued) s=await write({op:3,rev:s.rev})
  if(s.short && answer==='S' && s.next) s=await write({op:13,a:s.next,b:1,rev:s.rev})
  if(s.short && answer==='N' && s.reserved && !s.issued) s=await write({op:8,b:s.reserved,rev:s.rev})
  if(!s.short && s.reserved && !s.issued) s=await write({op:3,rev:s.rev})
  if(s.issued) await write({op:3,rev:s.rev})
}
function counts(){
  return {cases:0,errors:0,mismatch:0,exactHandoff:0,exactRemedy:0,exactFinal:0,attempts:0,stale:0,blocked:0,unsafe:0,duplicate:0,lostHandoff:0,lostFinal:0,shortCases:0,missingPairs:0,cancelClear:0,cancelResidual:0}
}
async function test(make){
  const total=counts(),branches={},failures=[],rows=[]
  for(const [index,plan] of plans.entries()) for(let eta=891;eta<=910;eta++) for(const branch of ['DS','DN','PS','PN']){
    const id=[index,eta,branch], stats=counts(), trace=[], expected=reference(plan,eta,branch)
    stats.cases++
    try{
      const model=await make([...plan.slice(0,2),930,890,20],plan[2])
      let before={reserved:plan[2],held:0,eta:890,due:930},issued=0
      async function write(event){
        stats.attempts++
        const state=await model.apply({...event})
        trace.push({event,state})
        if(state.status==='stale') stats.stale++
        if(state.status==='blocked') stats.blocked++
        if(state.status==='ok' && event.op===3){
          if(oracle(plan,before).short) stats.unsafe++
          if(issued++) stats.duplicate++
        }
        if(state.status==='ok' && event.op===8) stats[state.short?'cancelResidual':'cancelClear']++
        before=state
        return state
      }
      const delay={op:12,a:eta,rev:2},issue={op:3,rev:2}
      await write(branch[0]==='D'?delay:issue)
      const second=await write(branch[0]==='D'?issue:delay)
      if(second.eta!==eta) await write({...delay,rev:second.rev})
      const hand=await model.view()
      trace.push({event:'handoff',state:hand})
      const ref=expected.find(x=>x.event==='handoff').state
      stats.exactHandoff=+same(hand,ref)
      stats.exactRemedy=+(hand.short===ref.short && hand.next===ref.next)
      stats.lostHandoff=+(hand.eta!==eta)
      await relief(hand,branch[1],write)
      const end=await model.view()
      trace.push({event:'final',state:end})
      stats.exactFinal=+same(end,expected.at(-1).state)
      stats.lostFinal=+(end.eta!==eta)
      stats.shortCases=+(end.short>0)
      stats.missingPairs=end.short
      rows.push([...id,hand.short,hand.next,end.short,end.next,end.issued,end.reserved,stats.attempts])
    }catch(error){stats.errors++;trace.push({error:String(error)})}
    if(!same(trace,expected)){stats.mismatch++;failures.push({id,trace,expected})}
    branches[branch]??=counts()
    for(const key of Object.keys(stats)){total[key]+=stats[key];branches[branch][key]+=stats[key]}
  }
  return {total,branches,failures,rows}
}
async function main(){
  const result={sources,plans,columns:'planIndex eta branch handShort handNext finalShort finalNext issued reserved attempts'}
  for(const [name,make] of Object.entries({lambda,sheet})){
    result[name]=await test(make)
    console.log(name,result[name].total)
    if(result[name].total.mismatch) process.exitCode=1
  }
  fs.writeFileSync('results.json',JSON.stringify(result)+'\n')
}
main().finally(()=>child.stdin.end())
