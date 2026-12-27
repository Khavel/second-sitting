import {strict as assert} from 'node:assert'
import {readFile,writeFile} from 'node:fs/promises'
import {gridPlan,gridValues} from '../src/grid.mjs'
import {arriving,hh,tag} from '../src/model.mjs'
import {solve} from '../src/solver.mjs'
import {reserveReport,testLosses} from '../src/reserve.mjs'

const totals={feasible:0,fixed:0,ordinary:0,flexible:0,delayOnly:0,separate:0,combined:0,protected:0}
const examples=[]
const csv=['grid_line,opening_sets,request,booked_sets,due,tumblers_due,delayed_arrival,minutes_per_crate,best_fixed_ok,ordinary_replan_ok,flexible_ok,delay_only_ok,separate_ok,combined_ok,delayed_max,usual_order,flexible_order,delayed_flexible_order,delayed_unrecoverable_crates,one_less_verified']
for(let line=2;line<=9601;line++){
  const values=gridValues(line)
  const [opening,n,booked,due,arrival,minutes]=values
  const p=gridPlan(values),normal=solve(p)
  if(normal.max<n)continue
  totals.feasible++
  const order=ids=>ids.map(id=>tag(p,id)).join(' ')
  const report=reserveReport(p,n)
  const fixed=report.fixedQty===n
  const ordinary=testLosses(p,normal.pick.ids,n).rows.every(row=>row.ok)
  const flexible=report.flexQty===n
  assert.ok(flexible||(!fixed&&!ordinary))

  // The desk knows the revised arrival before it commits to the first crate.
  const tumblers=p.jobs.flatMap((job,id)=>job.type==='b'?[id]:[])
  const late=arriving(p,tumblers,arrival+5)
  const delayedMax=solve(late).max,delayOnly=delayedMax>=n
  const delayed=delayOnly?reserveReport(late,n):null
  const separate=flexible&&delayOnly,combined=delayed?.flexQty===n
  assert.ok(!combined||separate)
  let protectedByOne=false
  if(separate&&!combined){
    assert.equal(delayed.flexQty,n-1)
    const retry=testLosses(late,delayed.best.ids,n-1)
    assert.equal(retry.rows.length,7)
    assert.ok(retry.rows.every(row=>row.stays&&row.ok))
    protectedByOne=true
  }
  const flags={fixed,ordinary,flexible,delayOnly,separate,combined}
  for(const [key,ok] of Object.entries(flags))totals[key]+=Number(ok)
  totals.protected+=Number(protectedByOne)
  if([5512,7536,5485].includes(line))examples.push([line,separate,combined,protectedByOne])
  csv.push([line,opening,n,booked,hh(due),hh(arrival),hh(arrival+5),minutes,
    ...Object.values(flags).map(Number),delayedMax,order(normal.pick.ids),order(report.best.ids),
    delayed?order(delayed.best.ids):'',delayed?order(delayed.best.uncovered):'',protectedByOne?1:''].join(','))
}
console.log('Synthetic shifts with full immediate offer',totals)
assert.deepEqual(examples,[[5485,false,false,false],[5512,true,false,true],[7536,true,true,false]])
assert.deepEqual(totals,{feasible:2882,fixed:1704,ordinary:1766,flexible:1777,delayOnly:2691,separate:1699,combined:1643,protected:56})
const file=new URL('../evidence/combined.csv',import.meta.url)
const output=csv.join('\n')+'\n'
if(process.argv.includes('--csv'))await writeFile(file,output)
else assert.ok(output===(await readFile(file,'utf8')).replaceAll('\r\n','\n'),'Combined evidence changed. Inspect before refreshing.')
