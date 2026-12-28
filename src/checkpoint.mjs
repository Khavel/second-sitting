import {unpackDesk,countDesk,packDesk} from './handoff.mjs'
import {tenMinutes} from './model.mjs'
import {gridPlan,gridValues} from './grid.mjs'
import {solve} from './solver.mjs'
import {recover,revise} from './recovery.mjs'

export function drillToken(kind='drill'){
  const p=kind==='spares'?{
    v:1,kind:'sets',now:840,a:60,b:90,qty:60,need:'pair',
    orders:[{time:880,a:60,b:60}],
    jobs:['a','b'].map(type=>({type,qty:60,at:840,mins:20,held:0}))
  }:kind==='swap'?gridPlan([150,30,240,915,860,15]):tenMinutes()
  return packDesk(p,solve(p).pick.ids,p.now,p.qty)
}
export function practiceStart(m,practice){
  if(practice==='room'||practice==='five')return 3
  if(typeof practice==='string'){
    // The original first tumbler release may already have been replaced
    // by a recount. Its position in the original slip is fixed.
    const source=unpackDesk(m.key)
    return source.events.findIndex(r=>r.why==='release'&&r.b>0)
  }
  return practice?(m.key===drillToken('spares')?2:4):0
}
export function trialShift(code){
  if(code==='five'){
    // First recovery from the fresh 240-shift stress test.
    const jobs=[[30,10,845],[75,10,889],[75,14,888],[70,14,884],[40,8,861],[40,10,891],[65,10,877],[45,16,856]]
      .map(([qty,mins,at],i)=>({qty,mins,at,type:i<5?'a':'b',held:0}))
    const p={v:1,kind:'sets',now:845,a:140,b:140,qty:25,need:'pair',jobs,orders:[{time:941,a:223,b:223}]}
    return {manifest:unpackDesk(packDesk(p,[0,1,7,3,6,4,5,2],845,25)),done:3,change:{kind:'shelf',a:145,b:90,at:863}}
  }
  if(code==='room'){
    // Shift 4 from the matched spreadsheet trial, before the shelf correction.
    const jobs=[[30,10,890],[25,16,937],[60,15,906],[80,16,929],[55,15,900],[65,10,904],[40,16,936],[45,11,906]]
      .map(([qty,mins,at],i)=>({qty,mins,at,type:i<5?'a':'b',held:0}))
    const p={v:1,kind:'sets',now:890,a:105,b:100,qty:20,need:'pair',jobs,orders:[{time:968,a:187,b:187}]}
    const manifest=unpackDesk(packDesk(p,[0,2,5,7,4,1,6,3],890,20))
    return {manifest,done:3,change:{kind:'shelf',a:115,b:75,at:904}}
  }
  const parts=typeof code==='string'&&code.match(/^trial\.([1-9]\d{0,3})\.(short1|late5)$/)
  if(!parts)throw Error('Choose a simulation and incident.')
  const p=gridPlan(gridValues(Number(parts[1])))
  const plan=solve(p).pick
  if(plan.max<p.qty)throw Error('The original request did not fit.')
  const manifest=unpackDesk(packDesk(p,plan.ids,p.now,p.qty))
  const done=practiceStart(manifest,code)
  if(done<2||manifest.events[1].why!=='extra')throw Error('Check the first pickup.')
  const change=parts[2]==='short1'?{kind:'count',qty:59}:{kind:'delay',at:manifest.events[done].start+5}
  return {manifest,done,change}
}
// The receiving browser must replay this exact shift. The compact line
// records flag differences between versions. They never supply balances.
const recordLines=m=>m.events.map(r=>[
  r.why[0],r.id??-1,r.start??-1,r.time,r.a,r.b,r.was??-1])
function unpackChange(v){
  if(!Array.isArray(v)||![0,1,2,3,4].includes(v[0]))throw Error('Check the recorded change.')
  const [kind,n,b]=v
  if(kind===4)return {kind:'shelf',a:n,b,at:v[3]}
  return kind===0?{kind:'opening',a:n,b}:kind===1?{kind:'delay',at:n}:kind===3?{kind:'finish',at:n,qty:b}:{kind:'count',qty:n}
}
function recordHold(c){
  if(c===true)return []
  if(c.kind==='shelf')return [4,c.a,c.b,c.at]
  if(c.kind==='opening')return [0,c.a,c.b]
  if(c.kind==='delay')return [1,c.at]
  if(c.kind==='finish')return [3,c.at,c.qty]
  if(c.kind==='count')return [2,c.qty]
  throw Error('Review the unchecked change.')
}
export function carryShift(m,done,practice=false,hold=null){
  if((m.journal?.length||0)>12)throw Error('Use printed notes for a shift with more than 12 revisions.')
  if(done<Math.max(m.floor||0,practiceStart(m,practice),hold?0:1))throw Error('Confirm the opening count before passing this shift on.')
  if(hold&&done===m.events.length)throw Error('All lines are already checked.')
  countDesk(m,done)
  const data=[hold?2:1,m.key,typeof practice==='string'?practice:practice?1:0,m.journal||[],done,recordLines(m)]
  if(hold)data.push(recordHold(hold))
  return btoa(JSON.stringify(data)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
export function receiveShift(code){
  const guard=yes=>{if(!yes)throw Error('Check the handover. Use a fresh copy or compare the printed counts.')}
  guard(typeof code==='string'&&/^[a-zA-Z0-9_-]{1,4500}$/.test(code))
  const [v,key,demo,log,done,,draft]=JSON.parse(atob(code.replaceAll('-','+').replaceAll('_','/')))
  const trial=typeof demo==='string'
  guard([1,2].includes(v)&&(trial||[0,1].includes(demo))&&Array.isArray(log)&&log.length<=12)
  if(trial)guard(trialShift(demo==='takeover'?'trial.2433.short1':demo).manifest.key===key)
  else if(demo)guard(key===drillToken()||key===drillToken('swap')||key===drillToken('spares'))
  let m=unpackDesk(key)
  for(const [position,values,decision] of log){
    const alt=Array.isArray(decision)&&decision.length===2
    guard((alt||[0,1,2,3].includes(decision))&&position>=Math.max(m.floor||0,practiceStart(m,demo)))
    const extra=alt?{a:decision[0],b:decision[1]}:undefined
    m=revise(recover(m,position,unpackChange(values)),decision===3?'buffer':decision===1?'later':decision===2?'early':'onTime',extra)
  }
  const hold=v===2?(draft.length?unpackChange(draft):true):null
  const practice=trial?demo:!!demo
  guard(carryShift(m,done,practice,hold)===code)
  const manifest={...m,floor:done}
  const preview=hold&&hold!==true?recover(manifest,done,hold):null
  return {manifest,done,practice,paused:v===2,preview}
}

// Use a second, explicit decision before restoring any issued pieces.
export function correctCheck(m,done,practice=false,neverLeft=false){
  if(done<=Math.max(m.floor||0,practiceStart(m,practice)))throw Error('Verified lines stay locked.')
  countDesk(m,done)
  const why=m.events[done-1].why
  if((why==='firm'||why==='extra')&&!neverLeft)return null
  return done-1
}
