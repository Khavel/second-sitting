import test from 'node:test'
import assert from 'node:assert/strict'
import {trialShift,carryShift,receiveShift} from '../src/checkpoint.mjs'
import {queueChoices,proposedOrder,recover,revise,shiftNote} from '../src/recovery.mjs'

const {manifest:m,done,change}=trialShift('room')
const s=recover(m,done,change)
test('The two policies expose a seven-minute choice after a failed printed order',()=>{
  assert.equal(s.tried,5040)
  assert.deepEqual(s.printed.backup,{a:0,b:2})
  assert.deepEqual(queueChoices(s).map(c=>[c.ready,c.margin,c.swaps,c.stock]),[
    [968,0,8,'195 plates + 225 tumblers'],[961,7,9,'195 plates + 225 tumblers']])
  assert.match(shiftNote(m,done,s),/Most time to spare .*16:01/)
})
for(const [choice,code] of [['onTime',0],['early',2]]){
  test(choice+' preview matches confirmed checks and survives handover',()=>{
    const draft=proposedOrder(s,{a:0,b:0},choice==='early')
    const r=revise(s,choice)
    assert.deepEqual(draft.events,r.events)
    assert.deepEqual(draft.waits,r.waits)
    assert.deepEqual(r.events.slice(0,done),m.events.slice(0,done))
    assert.equal(r.events.filter(e=>e.why==='backup').length,0)
    const pickup=r.events.find(e=>e.why==='firm')
    assert.deepEqual([pickup.leftA,pickup.leftB,pickup.time],[8,38,968])
    assert.equal(r.journal.at(-1)[2],code)
    const saved=receiveShift(carryShift(r,r.floor,'room'))
    assert.deepEqual(saved.manifest.events,r.events)
    assert.equal(saved.done,done+1)
  })
}
test('An undecided handover stays on hold and restores both choices',()=>{
  const saved=receiveShift(carryShift(m,done,'room',change))
  assert.ok(saved.paused)
  assert.deepEqual(queueChoices(saved.preview),queueChoices(s))
  assert.deepEqual(saved.manifest.events,m.events)
})
test('Concurrent collections share the same deadline and both must be ready',()=>{
  const copy=structuredClone(m),i=copy.events.findIndex(e=>e.why==='firm')
  const e=copy.events[i]
  copy.events.splice(i,1,{...e,a:-10,b:-10,leftA:e.leftA+177,leftB:e.leftB+177},{...e,a:-177,b:-177,id:1})
  assert.deepEqual(queueChoices(recover(copy,done,change)),queueChoices(s))
})
test('No phantom alternative if spares are needed or both policies coincide',()=>{
  const t=trialShift('trial.2433.short1')
  for(const at of [855,856]){
    const x=recover(t.manifest,t.done,{kind:'shelf',a:120,b:59,at})
    assert.deepEqual(queueChoices(x),[])
    assert.throws(()=>revise(x,'early'))
    assert.equal(proposedOrder(x,{a:0,b:0},true),null)
  }
})
