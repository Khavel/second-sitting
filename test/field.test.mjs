import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fieldPlan,fieldKey,fieldSources} from '../src/field.mjs'
import {inspect} from '../src/solver.mjs'
import {lookup,displayPlan,callText} from '../src/view.mjs'
import {intro,insight} from '../src/paint.mjs'
import {unpackDesk,countDesk,packDesk} from '../src/handoff.mjs'
import {drillToken,practiceStart,trialShift,carryShift,receiveShift,correctCheck} from '../src/checkpoint.mjs'
import {recover,revise,fitSpares,proposedOrder} from '../src/recovery.mjs'
import {tag} from '../src/model.mjs'
import {gridValues} from '../src/grid.mjs'
import {incidentIndex,matchingLines,resultGroups} from '../src/incidents.mjs'

const read=name=>readFileSync(new URL('../evidence/'+name+'.csv',import.meta.url),'utf8')
const view=p=>displayPlan(p,lookup(p),'list')
const changeRecord=(s,fn)=>{
  const data=JSON.parse(Buffer.from(s,'base64url'))
  fn(data)
  return Buffer.from(JSON.stringify(data)).toString('base64url')
}

test('the 100-glass case covers three groups of 30 with no return credits',()=>{
  const p=fieldPlan('glasses'),v=view(p),m=unpackDesk(v.token)
  assert.equal(fieldKey(p),'glasses')
  assert.equal(inspect(p).max,40)
  assert.equal(v.qty,30)
  assert.equal(callText(v).action,'fourth')
  assert.deepEqual(m.events.map(x=>x.why),['opening','firm','firm','extra'])
  assert.deepEqual(m.events.map(x=>x.leftB),[100,70,40,10])
  assert.deepEqual(countDesk(m,4),{a:0,b:10,next:null})
  assert.ok(insight(v).includes(fieldSources.glasses))
  assert.match(insight(v),/invented/)
})

test('the hypothetical fourth request fails by one and the slip releases exactly ten',()=>{
  const p=fieldPlan('fourth'),v=view(p),m=unpackDesk(v.token)
  assert.equal(v.rows.at(-1).leftB,-1)
  assert.equal(callText(v).cta,'Offer 10 tumblers')
  assert.equal(m.events.at(-1).b,-10)
  assert.deepEqual(countDesk(m,5),{a:0,b:0,next:null})
  assert.throws(()=>unpackDesk(packDesk(p,[],p.now,11)))
})

test('the single-supplier festival scenario excludes all post-event returns',()=>{
  const p=fieldPlan('manly'),v=view(p),m=unpackDesk(v.token)
  assert.deepEqual(m.events.map(x=>x.a),[2386,-2000,-386])
  assert.equal(v.rows.at(-1).leftA,-14)
  assert.equal(callText(v).cta,'Offer 386 plates')
  assert.deepEqual(countDesk(m,3),{a:0,b:0,next:null})
  assert.ok(insight(v).includes(fieldSources.manly))
  assert.match(insight(v),/8,115/)
  assert.throws(()=>unpackDesk(packDesk(p,[],p.now,400)))
})

test('editing counts, hours or reservations removes a historical case label',()=>{
  for(const name of ['glasses','fourth','manly']){
    for(const edit of [p=>p.qty++,p=>p.now--,p=>p.orders[0][p.need]++,p=>p[p.need]++]){
      const p=fieldPlan(name)
      edit(p)
      assert.equal(fieldKey(p),null)
      assert.match(intro(p),/Custom plan/)
      assert.doesNotMatch(insight(view(p)),/Satija|Pages Hire/)
    }
  }
  assert.throws(()=>fieldPlan('unknown'))
})

test('spare plate practice preserves the alternate queue across an active and a paused handover',()=>{
  const m=unpackDesk(drillToken('spares')),change={kind:'delay',at:845}
  assert.equal(practiceStart(m,true),2)
  const pending=receiveShift(carryShift(m,2,true,change))
  assert.equal(pending.practice,true)
  const result=revise(pending.preview,'onTime',{a:73,b:0})
  assert.deepEqual(result.journal,[[2,[1,845],[60,0]]])
  const code=carryShift(result,result.floor,true)
  const received=receiveShift(code)
  assert.equal(received.done,3)
  assert.equal(received.practice,true)
  assert.deepEqual(received.manifest.ids,[1,0])
  assert.throws(()=>correctCheck(received.manifest,3,true))
  assert.throws(()=>receiveShift(changeRecord(code,x=>{x[3][0][2][0]=73})))
})

test('line 5403 can trade one spare tumbler for sixty spare plates and keep 15:00',()=>{
  const code='trial.5403.short1'
  const {manifest:m,done,change}=trialShift(code)
  assert.deepEqual(gridValues(5403),[120,60,180,900,855,15])
  assert.equal(done,3)
  const s=recover(m,done,change)
  assert.deepEqual(s.stock,{a:120,b:119})
  assert.equal(s.from,870)
  assert.equal(s.later.time,915)
  assert.deepEqual(s.options.map(o=>o.backup),[{a:0,b:1},{a:60,b:0}])
  assert.equal(fitSpares(s,{a:59,b:0}),null)
  for(const [a,b,queue] of [[60,0,['T2','T3']],[60,1,['P2','T2']]]){
    const fixed=revise(s,'onTime',{a,b})
    const slip=receiveShift(carryShift(fixed,fixed.floor,code))
    assert.equal(slip.practice,code)
    const pre=slip.manifest.events.filter(r=>r.why==='release'&&r.time>s.from&&r.time<=900)
    assert.deepEqual(pre.map(r=>tag(m.p,r.id)),queue)
    countDesk(slip.manifest,slip.manifest.events.length)
  }
})

test('the same forecast supports two different interventions with the correct locked prefix',()=>{
  for(const name of ['late5','short1']){
    const code='trial.5403.'+name
    const {manifest:m,done,change}=trialShift(code)
    const saved=carryShift(m,done,code,change)
    const copy=receiveShift(saved)
    assert.equal(copy.practice,code)
    assert.equal(copy.paused,true)
    assert.equal(copy.preview.from,name==='late5'?860:870)
    assert.equal(copy.preview.options.length,2)
    assert.throws(()=>correctCheck(m,done,code))
    assert.throws(()=>receiveShift(changeRecord(saved,x=>{x[2]='trial.2403.short1'})))
  }
})

test('a preview has the right counts and times without issuing a slip or accepting spares',()=>{
  const m=unpackDesk(drillToken('spares')),change={kind:'delay',at:845}
  const s=recover(m,2,change),original=carryShift(m,2,true,change)
  assert.equal(proposedOrder(s,{a:59,b:29}),null)
  for(const stock of [{a:73,b:29},{a:60,b:30}]){
    const draft=proposedOrder(s,stock)
    assert.deepEqual(draft.events,revise(s,'onTime',stock).events)
    assert.deepEqual(Object.keys(draft).sort(),['backup','events','p','waits'])
    assert.equal(carryShift(m,2,true,change),original)
    assert.equal(draft.events[4].time,880)
    assert.equal(draft.events[4].leftB,stock.b===29?30:0)
  }
})

test('the incident browser presents every checked line and keeps overlapping filters separate',()=>{
  const index=incidentIndex(read('shift-replay'),read('spare-options'),9600)
  assert.deepEqual(resultGroups.map(([filter])=>matchingLines(index.short1,filter).length),[18,64,1702,180,936,2882])
  assert.deepEqual(resultGroups.map(([filter])=>matchingLines(index.late5,filter).length),[273,0,2172,710,0,2882])
  for(const key of ['late5','short1'])assert.ok(matchingLines(index[key],'DS').includes(5403))
  assert.equal(matchingLines(index.short1,'r')[0],2433)
  assert.throws(()=>incidentIndex(read('shift-replay'),read('spare-options').trim().split('\n').slice(0,-1).join('\n'),9600))
})

test('unavailable shifts, lines outside the grid and incomplete links cannot open as a trial',()=>{
  for(const code of [null,'','trial.1.short1','trial.5403.delay','trial.9602.short1','trial.003.short1','trial.2.short1.','trial.5403.short1/'])
    assert.throws(()=>trialShift(code))
  const first=read('grid').trim().split(/\r?\n/).findIndex(row=>row.split(',')[10]==='0')+1
  assert.ok(first>1)
  assert.throws(()=>trialShift('trial.'+first+'.late5'))
})
