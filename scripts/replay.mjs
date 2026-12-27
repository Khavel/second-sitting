import {strict as assert} from 'node:assert'
import {bengaluru,tenMinutes,carterton,arriving,hh,tag} from '../src/model.mjs'
import {lookup,displayPlan} from '../src/view.mjs'
import {paperText,unpackDesk} from '../src/handoff.mjs'
const first=bengaluru()
const delay=arriving(first,[4,5,6],886)
for(const [name,p,expected] of [
  ['Bengaluru — ten-minute pause',tenMinutes(),[0,60,840,890]],
  ['Bengaluru — one minute too late',arriving(tenMinutes(),[3,4,5],891),[0,0,931,890]],
  ['Bengaluru',first,[0,60,840,885]],
  ['Bengaluru delay',delay,[0,0,931,885]],
  ['Carterton',carterton(),[20,40,720,738]]]){
  const summary=lookup(p)
  const {listed,r,limit}=summary
  assert.deepEqual([listed.max,r.max,r.earliest,limit.time],expected)
  const v=displayPlan(p,summary,r.max>=p.qty?'best':'later')
  console.log('\n'+name+' | '+r.tried+' distinct orders | '+listed.max+' as listed | '+r.max+' best now | latest return '+hh(limit.time))
  console.log(v.plan.ids.map(i=>tag(p,i)).join(' > '))
  console.log(paperText(unpackDesk(v.token)))
}
