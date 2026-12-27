// Compare the desk with an independent slot count before the first tumbler
// check. All remaining crates are present, equally sized and equally quick.
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {trialShift} from '../src/checkpoint.mjs'
import {countDesk} from '../src/handoff.mjs'
import {recover,revise,shelfBrief} from '../src/recovery.mjs'

const grid=(await readFile(new URL('../evidence/grid.csv',import.meta.url),'utf8')).trim().split(/\r?\n/).slice(1)
const delays=[0,1,5]
const counts=delays.map(()=>({same:0,swap:0,hold:0}))
const follow=delays.map(()=>0)
let skipped=0
for(const [i,row] of grid.entries()){
  if(row.split(',')[10]!=='1')continue
  const {manifest:m,done}=trialShift('trial.'+(i+2)+'.short1')
  const {a,b,next}=countDesk(m,done)
  if(!b){skipped++;continue}
  const due=m.p.orders[0],left=m.events.slice(done).filter(r=>r.why==='release')
  const minutes=next.time-next.start
  assert.ok(left.every(r=>m.p.jobs[r.id].at<=next.start&&r.time-r.start===minutes&&r.a+r.b===60))
  let first
  for(const [j,delay] of delays.entries()){
    const at=next.start+delay
    const n=Math.min(left.length,Math.floor((due.time-at)/minutes))
    const plates=left.filter(r=>r.a).length
    const possible=k=>a+60*k>=due.a&&b-1+60*(n-k)>=due.b
    const same=possible(left.slice(0,n).filter(r=>r.a).length)
    const can=Array.from({length:n+1},(_,k)=>k).some(k=>k<=plates&&n-k<=left.length-plates&&possible(k))
    const s=recover(m,done,{kind:'shelf',a,b:b-1,at})
    const label=shelfBrief(s)[0]
    assert.equal(label,same?'Keep the order':can?'Change the order':'Hold the pickup')
    if(can){
      const adjusted=revise(s,'onTime',{a:0,b:0})
      assert.deepEqual(adjusted.events.slice(0,done),m.events.slice(0,done))
      assert.ok(adjusted.events.every(e=>e.leftA>=0&&e.leftB>=0))
    }
    const group=same?'same':can?'swap':'hold'
    if(!j)first=group
    if(first==='swap'&&can)follow[j]++
    counts[j][group]++
  }
}
assert.deepEqual(counts[0],{same:1702,swap:64,hold:882})
assert.equal(skipped,234)
console.log('Excluded empty shelves',skipped)
delays.forEach((delay,i)=>console.log('Minutes',delay,counts[i],'of original 64 still feasible',follow[i]))
