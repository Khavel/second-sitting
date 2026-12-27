import test from 'node:test'
import assert from 'node:assert/strict'
import {bengaluru,carterton,arriving} from '../src/model.mjs'
import {lookup,displayPlan,callText} from '../src/view.mjs'
import {board} from '../src/paint.mjs'
import {deskContent} from '../src/share.mjs'
const see=(p,mode='list')=>displayPlan(p,lookup(p),mode)
const crate=(type,at=840)=>({type,qty:60,held:0,mins:15,at})
test('an opening shortage is not attributed to an unrelated pickup',()=>{
  const p={...bengaluru(),a:100,b:20,orders:[{time:845,a:10,b:0},{time:855,a:80,b:0}],jobs:[crate('b'),crate('a')]}
  const v=see(p)
  assert.equal(v.deficit.why,'extra')
  assert.doesNotMatch(callText(v).body,/14:05/)
  assert.match(callText(v).body,/20|40/)
  assert.match(board(v),/Opening|Ready now/)
})
test('an alternative time can precede a later commitment',()=>{
  const p={...carterton(),qty:55}
  const now=see(p,'best')
  assert.equal(now.qty,40)
  assert.match(deskContent(now),/at 12:00/)
  const later=see(p,'later')
  assert.equal(later.when,732)
  assert.equal(later.have.b,35)
  assert.doesNotMatch(board(later),/Before the later offer/)
  assert.match(board(later),/12:12 offer/)
})
test('the last possible arrival can require changing the queue',()=>{
  const p={...bengaluru(),a:60,b:60,orders:[{time:885,a:60,b:60}],jobs:[crate('b'),crate('a')]}
  const v=see(p)
  assert.equal(v.limit.time,870)
  assert.match(callText(v).body,/reorder|replan|across all/i)
  const late=see(arriving(p,[0],870),'best')
  assert.deepEqual(late.plan.ids,[1,0])
})
test('the return dial keeps its exact set of crates when times coincide',()=>{
  const p=arriving(bengaluru(),[6],886),group=lookup(p).group
  assert.deepEqual(group,[6])
  const same=arriving(p,group,885)
  assert.deepEqual(lookup(same,group).group,[6])
  assert.deepEqual(arriving(same,lookup(same,group).group,886),p)
  assert.throws(()=>lookup(same,[0,4]))
  assert.throws(()=>lookup(same,[6,6]))
})
test('a failed existing pickup is isolated from the proposed loan',()=>{
  const v=see({...bengaluru(),jobs:[]})
  assert.equal(v.plan.max,-1)
  assert.ok(v.rows.every(r=>r.why!=='extra'))
  assert.equal(v.have.a,120)
  assert.equal(v.token,null)
  assert.match(board(v),/Without the new loan/)
  assert.match(board(v),/No incoming stock is listed/)
})
