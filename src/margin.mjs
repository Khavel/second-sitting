import {inspect} from './solver.mjs'
import {packDesk} from './handoff.mjs'

// Keep this exact queue and all times. A single missing usable piece
// lowers only its own type's balance, from that crate's release onward.
export function pieceMargin(p,ids){
  if(p?.need!=='pair')throw Error('Choose a paired set request.')
  if(!Array.isArray(ids))throw Error('Supply the complete crate order.')
  const {steps,balance,max}=inspect(p,[...ids])
  const normal=Math.min(p.qty,max)
  // A loss matters exactly when it precedes or coincides with a tight
  // balance for that type. No loss can lower paired capacity by over one.
  const tight={a:-1,b:-1}
  if(normal>=0)for(const row of balance){
    if(row.a===normal)tight.a=row.time
    if(row.b===normal)tight.b=row.time
  }
  const threats=[]
  let tried=0
  for(const step of steps){
    if(!step.a&&!step.b)continue
    tried++
    if(step.time<=tight[p.jobs[step.id].type])threats.push(step.id)
  }
  const protectedQty=threats.length?normal-1:normal
  const token=protectedQty>0?packDesk(p,ids,p.now,protectedQty):null
  return {normal,protectedQty,token,threats,tried}
}
