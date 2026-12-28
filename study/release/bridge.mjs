import {readFileSync} from 'node:fs'
import {tenMinutes} from '../../src/model.mjs'
import {solve} from '../../src/solver.mjs'
import {handoffPlan} from '../../src/bridge.mjs'
// Build the same planner state an imported source row describes, then
// execute the planner and its real transfer check, independent of the oracle.
export function transfer(c){
  const [a,b,t,u,d]=c.plan
  const p=tenMinutes()
  p.a=p.b=a;p.qty=c.request;p.orders=[{a:b,b,time:t}]
  for(const j of p.jobs){j.mins=d;j.at=j.type==='a'?840:u}
  const r=solve(p)
  return handoffPlan({p,r,plan:r.pick,when:840})
}
console.log(JSON.stringify(JSON.parse(readFileSync(0,'utf8')).map(transfer)))
