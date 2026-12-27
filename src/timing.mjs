import {gridPlan,gridValues} from './grid.mjs'
import {packDesk,unpackDesk} from './handoff.mjs'
import {solve,inspect} from './solver.mjs'
import {recover} from './recovery.mjs'

// Hold one usable piece from the very same crate in both runs. Compare
// knowledge before the first check with discovery when that crate clears.
// Both keep the full issue fixed. Neither gets extra time or stock.
export function compareNotice(line){
  const p=gridPlan(gridValues(line))
  const initial=solve(p)
  if(initial.max<p.qty)throw Error('Choose a forecast with a full initial loan.')
  const planned=initial.pick.ids
  const slip=unpackDesk(packDesk(p,planned,p.now,p.qty))
  const done=slip.events.findIndex(r=>r.why==='release'&&r.b>0)
  const first=slip.events[done]
  const flagged={...p,jobs:p.jobs.map((j,i)=>i===first.id?{...j,held:j.held+1}:j)}
  const unchanged=inspect(flagged,planned).max>=p.qty
  const early=solve(flagged)
  const late=recover(slip,done,{kind:'count',qty:first.b-1})
  const help=late.onTime.backup
  const atStart=early.max>=p.qty
  const atCheck=help.a+help.b===0
  if(atCheck&&!atStart||unchanged&&!atCheck)throw Error('Check the locked prefix.')
  const category=unchanged?'unchanged':atCheck?'either':atStart?'earlyOnly':'neither'
  const deadline=p.orders[0].time
  // Both panels show the request withdrawn, even if it would fail.
  // Only actual releases by the deadline count. No proposed extras.
  function beforePickup(rows){
    const cleared=rows.filter(r=>r.time<=deadline)
    const stock={a:p.a-p.qty,b:p.b-p.qty}
    for(const row of cleared){stock.a+=row.a;stock.b+=row.b}
    return {cleared,stock}
  }
  const startView=beforePickup(early.pick.steps)
  const afterView=beforePickup([...late.prefix.filter(r=>r.why==='release'),...late.onTime.steps])
  return {line,p,planned,slip,done,first,flagged,early,late,atStart,atCheck,category,startView,afterView}
}
