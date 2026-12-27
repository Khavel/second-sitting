import test from 'node:test'
import assert from 'node:assert/strict'
import {tenMinutes,carterton,arriving} from '../src/model.mjs'
import {inspect} from '../src/solver.mjs'
import {displayPlan,lookup,delayTrial} from '../src/view.mjs'
import {delayPanel} from '../src/paint.mjs'

const view=p=>displayPlan(p,lookup(p),'best')
test('a late driver before handover and the cost of committing early are different questions',()=>{
  const v=view(tenMinutes())
  for(const d of [1,5,10,15,30]){
    const {robust,draw,missing,at}=delayTrial(v,d)
    assert.equal(at,890+d)
    assert.equal(robust.max, d<=20?0:-1)
    assert.equal(robust.earliest,d<=20?930+d:null)
    assert.deepEqual(draw,{a:60,b:60})
    assert.deepEqual(missing,{a:0,b:d<=20?60:120})
  }
  assert.match(delayPanel(v,5),/15:35/)
  assert.match(delayPanel(v,5),/60 tumblers/)
  assert.equal(v.p.jobs[3].at,890)
  assert.equal(v.r.max,60)
  assert.throws(()=>delayTrial(v,0))
  assert.throws(()=>delayTrial(v,550))
})

test('the delayed queue covers every earlier arrival with a single fixed offer',()=>{
  for (const p of [tenMinutes(),carterton()]){
    const v=view(p)
    for (const d of [1,5,10,15,30]){
      const {robust}=delayTrial(v,d)
      if(robust.max<0)continue
      const {a,b}=robust.pick.offer
      for(let earlier=0;earlier<=d;earlier++){
        const check=inspect(arriving(p,v.group,p.jobs[v.group[0]].at+earlier),robust.pick.ids)
        assert.ok(check.a>=a && check.b>=b)
        const alt=robust.alternative
        if(alt){
          const q=inspect(arriving(p,v.group,p.jobs[v.group[0]].at+earlier),alt.ids)
          assert.ok(q.earliest<=robust.earliest)
        }
      }
    }
  }
})

test('minimum replacement count for an irreversible issue matches explicit stock top-ups',()=>{
  const p=carterton()
  p.a=2;p.b=3;p.qty=4;p.orders=[{time:750,a:0,b:3}]
  p.jobs=p.jobs.map(j=>({...j,qty:2}))
  const v=view(p),{draw,missing,robust}=delayTrial(v,10)
  assert.deepEqual(draw,{a:2,b:2})
  assert.deepEqual(missing,{a:0,b:2})
  assert.equal(robust.max,2)
  const late=arriving(p,v.group,740)
  const feasible=(x,y)=>[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,1,0],[2,0,1]].some(ids=>
    inspect({...late,a:late.a-draw.a+x,b:late.b-draw.b+y},ids).max>=0)
  assert.ok(feasible(missing.a,missing.b))
  for(let n=0;n<missing.a+missing.b;n++)for(let a=0;a<=n;a++)assert.ok(!feasible(a,n-a))
})
