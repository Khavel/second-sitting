import test from 'node:test'
import assert from 'node:assert/strict'
import {checkRegister,heldExample,readRegister,compareQueue} from '../src/register.mjs'

const demo=checkRegister(readRegister(heldExample.replace('46,,0,19','46,,9,19')))
const send=data=>async()=>({ok:true,json:async()=>data})
test('independent check has numbers only and receives no expected offer',async()=>{
  assert.equal(await compareQueue(demo,async(url,o)=>{
    assert.match(url,/eu-north-1\.on\.aws\/verify$/)
    assert.equal(o.credentials,'omit')
    assert.equal(o.headers['x-shift-consent'],'verify')
    assert.match(o.body,/^[0-9,\[\]]+$/)
    const s=JSON.parse(o.body)
    assert.equal(s.length,7)
    assert.deepEqual(s.slice(0,5),[780,118,85,52,[[864,187,151]]])
    assert.deepEqual(s[5][3],[1,46,9,787,19])
    assert.deepEqual(s[6],demo.order.map(i=>i-1))
    return send([44,44,5040])()
  }),5040)
})
test('mismatched proposed, optimal, or partial checks cannot confirm the estimate',async()=>{
  for(const a of [[36,44,5040],[44,45,5040],[44,44,5039],[45,45,5040]])assert.equal(await compareQueue(demo,send(a)),0)
  await assert.rejects(compareQueue(demo,send([])))
  await assert.rejects(compareQueue(demo,async()=>({ok:false})))
})
test('uncovered booking differs from a zero offer',async()=>{
  const empty=checkRegister(readRegister(heldExample.split('\n').slice(0,3).join('\n')))
  assert.equal(await compareQueue(empty,send([-1,-1,1])),1)
  assert.equal(await compareQueue(empty,send([0,0,1])),0)
})
