import {strict as assert} from 'node:assert'
import {hh} from '../src/model.mjs'
import {inspect,solve} from '../src/solver.mjs'
import {gridPlan,availableFirst} from '../src/grid.mjs'

// In this special grid only, each extra group of 60 paired pieces needs
// two checks, one of which cannot start before the tumblers arrive.
// Do all required plates first. Then all required tumblers. Thus the
// smaller of the two capacity bounds is attainable, capped at 3 pairs.
function simpleMaximum(opening,firm,deadline,arrival,mins){
  const pairs=Math.min(3,Math.floor((deadline-840)/(2*mins)),Math.max(0,Math.floor((deadline-arrival)/mins)))
  const spare=opening+60*pairs-firm
  return spare<0?-1:Math.min(opening,spare)
}
export function benchmark(){
  const examples=[]
  const counts={cells:0,firmImpossible:0,shelfYes:0,shelfFalse:0,listedYes:0,balancedYes:0,searchYes:0,vsListed:0,vsBalanced:0}
  const rows=['opening_pairs,extra_pairs,firm_pairs,firm_time,tumbler_arrival,minutes_per_crate,firm_possible,shelf_yes,listed_yes,balanced_yes,search_yes,max_now,earliest_full_time']
  for(const opening of [60,90,120,150])
  for(const qty of [30,60,90,120])
  for(const firm of [180,210,240,270])
  for(const deadline of [900,915,930,945,960])
  for(const arrival of [855,860,865,870,875,880,885,890,895,900])
  for(const minutes of [10,15,20]){
    const values=[opening,qty,firm,deadline,arrival,minutes]
    const p=gridPlan(values,false)
    const shelf=qty<=opening
    const listed=inspect(p).max>=qty
    const balanced=inspect(p,availableFirst(p)).max>=qty
    const r=solve(p),search=r.max>=qty
    assert.equal(r.max,simpleMaximum(opening,firm,deadline,arrival,minutes))
    if(search&&!balanced)examples.push(values)
    assert.ok(!listed||search)
    assert.ok(!balanced||search)
    assert.ok(!search||shelf)
    counts.cells++
    counts.firmImpossible+=r.max<0
    counts.shelfYes+=shelf
    counts.shelfFalse+=shelf&&!search
    counts.listedYes+=listed
    counts.balancedYes+=balanced
    counts.searchYes+=search
    counts.vsListed+=search&&!listed
    counts.vsBalanced+=search&&!balanced
    rows.push([opening,qty,firm,hh(deadline),hh(arrival),minutes,+(r.max>=0),+shelf,+listed,+balanced,+search,r.max,r.earliest===null?'':hh(r.earliest)].join(','))
  }
  assert.equal(counts.cells,9600)
  
  assert.equal(examples.length,counts.vsBalanced)
  return {counts,examples,csv:rows.join('\n')+'\n'}
}
