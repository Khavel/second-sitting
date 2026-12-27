import {strict as assert} from 'node:assert'
import {readFile,writeFile} from 'node:fs/promises'
import {gridPlan,gridValues} from '../src/grid.mjs'
import {hh,tag} from '../src/model.mjs'
import {solve} from '../src/solver.mjs'
import {reserveReport,testLosses} from '../src/reserve.mjs'

// A separate calculation specific to the study. Use letters and counts,
// without the general queue functions, prefix test or desk. There are 35
// ways to arrange four P and three T. Check remaining whole slots and
// remaining full crates at the moment each possible shortage is known.
function words(a,b,start=''){
  if(!a&&!b)return [start]
  return [...(a?words(a-1,b,start+'a'):[]),...(b?words(a,b-1,start+'b'):[])]
}
const permutations=words(4,3)
function countSlots(input,order){
  const [opening,extra,booked,due,arrival,duration]=input
  const need=booked+extra-opening
  let a=0,b=0,t=840,unresolved=0
  for(const type of order){
    const plate=type==='a'
    t=Math.max(t,plate?840:arrival)+duration
    if(t>due)break
    if(plate)a++
    else b++
    const leftA=Math.max(0,Math.ceil((need-60*a+Number(plate))/60))
    const leftB=Math.max(0,Math.ceil((need-60*b+Number(!plate))/60))
    if(leftA>4-a||leftB>3-b||leftA+leftB>Math.floor((due-t)/duration)||
       leftB>Math.max(0,Math.floor((due-Math.max(t,arrival))/duration)))unresolved++
  }
  if(Math.min(a,b)*60<need)return null
  return {fixed:(a*60===need?a:0)+(b*60===need?b:0),changing:unresolved}
}
const sums={plans:0,losses:0,originalFixed:0,anyFixed:0,originalReactive:0,bestReactive:0,improveStart:0,mustChoose:0}
const shared=[],differentFixed=[]
const csv=['grid_line,issued,booked,deadline,usual_order,selected_order,usual_fixed_misses,usual_adaptive_misses,best_fixed_misses,selected_fixed_misses,selected_adaptive_misses,best_fixed_offer,best_adaptive_offer']
assert.equal(permutations.length,35)
for(let line=2;line<=9601;line++){
  const input=gridValues(line),p=gridPlan(input),r=solve(p)
  if(r.max<p.qty)continue
  const v=reserveReport(p,p.qty)
  const usual=testLosses(p,r.pick.ids,p.qty)
  const seq=ids=>ids.map(id=>tag(p,id)).join(' ')
  const letters=ids=>ids.map(id=>p.jobs[id].type).join('')
  const counts=rows=>({fixed:rows.filter(s=>!s.stays).length,changing:rows.filter(s=>!s.ok).length})
  const base=counts(usual.rows),pick=counts(v.rows),fixed=v.fixed.exposed.length
  assert.deepEqual(countSlots(input,letters(r.pick.ids)),base)
  assert.deepEqual(countSlots(input,letters(v.best.ids)),pick)
  const options=permutations.map(q=>countSlots(input,q)).filter(Boolean)
  assert.equal(v.feasible,options.length)
  assert.equal(fixed,Math.min(...options.map(o=>o.fixed)))
  assert.equal(pick.changing,Math.min(...options.map(o=>o.changing)))
  assert.equal(pick.fixed,Math.min(...options.filter(o=>o.changing===pick.changing).map(o=>o.fixed)))
  sums.plans++;sums.losses+=v.rows.length
  sums.originalFixed+=Number(!base.fixed);sums.anyFixed+=Number(!fixed)
  sums.originalReactive+=Number(!base.changing);sums.bestReactive+=Number(!pick.changing)
  sums.improveStart+=Number(!pick.changing&&base.changing>0)
  sums.mustChoose+=Number(!pick.changing&&fixed>0)
  if(!pick.changing&&base.changing>0)(fixed?shared:differentFixed).push(line)
  csv.push([line,p.qty,p.orders[0].a,hh(p.orders[0].time),seq(r.pick.ids),seq(v.best.ids),base.fixed,
    base.changing,fixed,pick.fixed,pick.changing,v.fixedQty,v.flexQty].join(','))
}
assert.deepEqual(sums,{plans:2882,losses:20174,originalFixed:1702,anyFixed:1704,originalReactive:1766,bestReactive:1777,improveStart:11,mustChoose:73})
console.log('One missing piece in any crate, all releases on schedule',sums)
assert.equal(shared.length,9)
assert.deepEqual(differentFixed,[7282,7285])
console.log('11 improvements over the usual start. Of these, 9 need a conditional response and 2 can also use a better fixed order.')
const file=new URL('../evidence/last-check.csv',import.meta.url)
const output=csv.join('\n')+'\n'
if(process.argv.includes('--csv'))await writeFile(file,output)
else assert.ok(output===(await readFile(file,'utf8')).replaceAll('\r\n','\n'),'Last-check reference changed. Inspect the results before refreshing.')
