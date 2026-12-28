import test from 'node:test'
import assert from 'node:assert/strict'
import {sampleSheet,scanDraft,reviewedPlan} from '../src/scan.mjs'
import {tenMinutes} from '../src/model.mjs'
test('The photo walkthrough reproduces the opening school scenario',()=>{
  assert.deepEqual(reviewedPlan(sampleSheet),tenMinutes())
})
test('An illegible number or unknown piece cannot become a guessed value',()=>{
  const x=structuredClone(sampleSheet)
  x.plates=null;x.tumblers=false;x.crates[1][0]='<img>';x.crates[2][4]='20';x.pickups[0][0]='29:30'
  const r=scanDraft(x)
  assert.deepEqual([r.plates,r.tumblers,r.crates[1][0],r.crates[2][4],r.pickups[0][0]],['','','','',''])
  assert.throws(()=>reviewedPlan(x))
})
test('Malformed counts and contradictory timelines stay in review',()=>{
  for(const change of [x=>x.crates.push(...x.crates),x=>x.pickups=[],x=>x.crates[0][2]=61,x=>x.pickups[0][0]='12:59',x=>x.request=1.5,x=>x.crates[0][4]=0]){
    const x=structuredClone(sampleSheet);change(x);assert.throws(()=>reviewedPlan(x))
  }
})
test('A reviewed correction flows to the planner without changing the source',()=>{
  const x=scanDraft(sampleSheet);x.crates[0][2]=1;x.now='13:50'
  assert.equal(reviewedPlan(x).jobs[0].held,1)
  assert.equal(sampleSheet.crates[0][2],0)
})
