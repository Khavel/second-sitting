import test from 'node:test'
import assert from 'node:assert/strict'
import {trialShift,carryShift,receiveShift} from '../src/checkpoint.mjs'
import {recover,revise,bufferIndex,proposedOrder,queueChoices} from '../src/recovery.mjs'

const {manifest:m,done,change}=trialShift('five')
const s=recover(m,done,change)
test('Five minutes with two swaps instead of five, with all past work intact',()=>{
  assert.equal(bufferIndex(s),2)
  assert.deepEqual(queueChoices(s,true).map(x=>[x.swaps,x.margin]),[[1,0],[5,24],[2,8]])
  const p=proposedOrder(s,{a:0,b:0},'buffer'), r=revise(s,'buffer')
  assert.deepEqual(p.events,r.events)
  assert.deepEqual(r.events.slice(0,done),m.events.slice(0,done))
  assert.equal(r.events.filter(e=>e.why==='backup').length,0)
  assert.match(r.notes.at(-1),/Five-minute buffer/)
  const restored=receiveShift(carryShift(r,r.floor,'five'))
  assert.deepEqual(restored.manifest.events,r.events)
  assert.equal(restored.manifest.journal[0][2],3)
})
test('No duplicated choices when the earliest queue is the buffer',()=>{
  const t=trialShift('room'), x=recover(t.manifest,t.done,t.change)
  assert.equal(queueChoices(x,true).length,2)
  assert.equal(bufferIndex(x),1)
  assert.equal(x.buffer.ready,x.early.ready)
})
test('A request for five minutes cannot create an infeasible queue',()=>{
  const t=trialShift('trial.2433.short1')
  for(const at of [855,856]){
    const x=recover(t.manifest,t.done,{kind:'shelf',a:120,b:59,at})
    assert.equal(x.buffer,null)
    assert.throws(()=>revise(x,'buffer'))
    assert.equal(proposedOrder(x,{a:0,b:0},'buffer'),null)
  }
})
