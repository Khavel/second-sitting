import test from 'node:test'
import assert from 'node:assert/strict'
import {gridPlan,gridValues} from '../src/grid.mjs'
import {arriving,hh,tenMinutes} from '../src/model.mjs'
import {callText,displayPlan,lookup} from '../src/view.mjs'
import {board,insight} from '../src/paint.mjs'
import {readView,saveView} from '../src/share.mjs'

const best=(p,group)=>displayPlan(p,lookup(p,group),'best')
function conditional(v,at,label){
  const c=callText(v)
  assert.equal(v.full,true,label)
  assert.deepEqual(v.limit,{status:'limited',time:at},label)
  assert.equal(c.heading,v.p.qty+' if on time.',label)
  assert.ok(c.body.split(/[.!?]/)[0].includes(hh(at)),label+' — '+c.body)
  for(const sentence of c.body.split(/[.!?]/)){
    if(/\blend\b.*\bnow\b/i.test(sentence))assert.match(sentence,/\b(?:if|provided|unless)\b/i,label)
  }
}

test('all 191 grid forecasts with no slack state the binding arrival before authorising a loan',()=>{
  let count=0
  for(let line=2;line<=9601;line++){
    const values=gridValues(line)
    const [ready,qty,firm,due,at,mins]=values
    // Equal stock and 60-piece crates require n returns of each type.
    // The last possible start for n consecutive tumbler checks binds
    // only if all required plate checks can finish before that start.
    const n=Math.ceil((firm+qty-ready)/60)
    if(qty>ready||n<1||n>3||due-at!==n*mins||at-840<n*mins)continue
    conditional(best(gridPlan(values)),at,'grid line '+line)
    count++
  }
  assert.equal(count,191)
})

test('rebuilding plates first or adding one ready plate keeps the tumbler warning',()=>{
  const rebuilt=gridPlan([120,60,180,930,890,20],false)
  conditional(best(rebuilt),890,'manual rebuild')
  conditional(best({...tenMinutes(),a:121}),890,'121 plates')
})

test('14:49 has slack, 14:50 binds and 14:51 rules out the full loan now',()=>{
  const at=t=>best(arriving(tenMinutes(),[3,4,5],t))
  const early=at(889),late=at(891)
  assert.equal(early.full,true)
  assert.equal(early.limit.time,890)
  assert.doesNotMatch(callText(early).key,/no time to spare/i)
  conditional(at(890),890,'14:50')
  assert.equal(late.full,false)
  assert.equal(late.qty,0)
  assert.notEqual(callText(late).action,'stress')
})

test('restoring T3 alone after shifting it back to 14:50 offers no stress action without a cutoff',()=>{
  const shifted=best(arriving(tenMinutes(),[5],891),[5])
  const restored=best(arriving(shifted.p,shifted.group,890),shifted.group)
  const {p,mode,group}=readView(JSON.parse(JSON.stringify(saveView(restored))))
  const v=displayPlan(p,lookup(p,group),mode)
  assert.deepEqual(v.group,[5])
  assert.equal(v.limit.status,'independent')
  assert.notEqual(callText(v).action,'stress')
  assert.doesNotMatch(board(v)+insight(v),/data-do="stress"/)
})
