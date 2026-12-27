import test from 'node:test'
import assert from 'node:assert/strict'
import jsQR from 'jsqr'
import {readFile} from 'node:fs/promises'
import {bengaluru,tenMinutes,carterton,arriving,encode,decode} from '../src/model.mjs'
import {inspect,solve} from '../src/solver.mjs'
import {displayPlan,lookup} from '../src/view.mjs'
import {board} from '../src/paint.mjs'
import {gridPlan} from '../src/grid.mjs'
import {paperText,unpackDesk} from '../src/handoff.mjs'
import {qrFor,csvFor,planFragment,deskLink,privatePage,plannerLink} from '../src/share.mjs'
import {benchmark} from '../scripts/sweep.mjs'

test('the ten-minute pause is a computed result of the same seven crates',()=>{
  const p=tenMinutes()
  assert.deepEqual(p,gridPlan([120,60,180,930,890,20]))
  const l=lookup(p)
  assert.equal(l.r.tried,35)
  assert.equal(l.listed.max,0)
  assert.equal(l.r.max,60)
  assert.deepEqual(l.r.pick.ids,[0,1,3,4,2,5,6])
  assert.deepEqual(l.r.pick.steps.map(s=>s.time),[860,880,910,930,950,970,990])
  const v=displayPlan(p,l,'best')
  assert.deepEqual(v.have,{a:180,b:180})
  assert.deepEqual(unpackDesk(v.token).waits,[{id:3,from:880,until:890}])
  assert.match(board(v),/WAIT/)
  assert.match(paperText(unpackDesk(v.token)),/14:40-14:50 WAIT for T1/)
  assert.match(csvFor(v),/15:30,Booking 1,-180,-180,0,0/)
  const late=arriving(p,l.group,891)
  assert.equal(solve(late).max,0)
  assert.equal(solve(late).earliest,931)
  const proposed=displayPlan(late,lookup(late),'later')
  assert.equal(unpackDesk(proposed.token).time,931)
  assert.deepEqual(proposed.have,{a:240,b:180})
  const [encoded,mode,cluster]=planFragment(proposed).slice('#plan='.length).split('.')
  assert.deepEqual(decode(encoded),late)
  assert.equal(mode,'later')
  assert.equal(cluster,'345')
})

test('all generated rows match a separate capacity bound and all exceptions replay',async()=>{
  const {counts,examples,csv}=benchmark()
  assert.deepEqual(counts,{cells:9600,firmImpossible:3168,shelfYes:7800,shelfFalse:4918,listedYes:2127,balancedYes:2861,searchYes:2882,vsListed:755,vsBalanced:21})
  assert.equal(csv,(await readFile(new URL('../evidence/grid.csv',import.meta.url),'utf8')).replaceAll('\r\n','\n'))
  assert.equal(new Set(examples.map(x=>x.join(','))).size,21)
  for(const values of examples){
    const p=gridPlan(values)
    assert.ok(inspect(p).max<p.qty)
    const v=displayPlan(p,lookup(p),'best')
    assert.ok(unpackDesk(v.token).waits.length)
    assert.equal(v.qty,p.qty)
  }
})

// A separate search for the grid only. Model a desk that MUST start a
// ready crate. Allow either type when both have arrived. Work in counts,
// never calling the planner or relying on its tie-breaks.
function busyCapacity(deadline,arrival,minutes,now=840,plates=0,tumblers=0){
  if(now+minutes>deadline || plates+tumblers===7)return Math.min(plates,tumblers)
  let best=-1
  if(plates<4)best=busyCapacity(deadline,arrival,minutes,now+minutes,plates+1,tumblers)
  if(tumblers<3 && now>=arrival){
    best=Math.max(best,busyCapacity(deadline,arrival,minutes,now+minutes,plates,tumblers+1))
  }
  // Forced idle time is allowed only if no remaining crate is at the desk.
  return best>=0?best:busyCapacity(deadline,arrival,minutes,arrival,plates,tumblers)
}
test('all 21 exceptions require deliberate waiting even with a perfect choice among ready crates',async()=>{
  const rows=(await readFile(new URL('../evidence/grid.csv',import.meta.url),'utf8')).trim().split(/\r?\n/).slice(1)
  const minute=clock=>Number(clock.slice(0,2))*60+Number(clock.slice(3))
  let exceptions=0
  for(const row of rows){
    const [opening,qty,booked,due,back,duration,,,,balanced,exact]=row.split(',')
    const cleared=busyCapacity(minute(due),minute(back),Number(duration))
    const full=Number(qty)<=Number(opening) && Number(opening)+60*cleared>=Number(booked)+Number(qty)
    assert.equal(Number(full),Number(balanced),row)
    if(!full && Number(exact))exceptions++
  }
  assert.equal(rows.length,9600)
  assert.equal(exceptions,21)
})

test('a published catering example with no incoming stock retains the 50-plate shortfall',async()=>{
  const p=JSON.parse(await readFile(new URL('../examples/Catering.json',import.meta.url),'utf8'))
  const v=displayPlan(p,lookup(p),'best')
  assert.equal(v.r.max,350)
  assert.equal(v.r.earliest,null)
  assert.deepEqual(v.gap,{a:50,b:0})
  assert.match(board(v),/No incoming stock is listed/)
  const slip=unpackDesk(v.token)
  assert.equal(slip.n,350)
  assert.equal(slip.events.at(-1).leftA,0)
  // Our variation. Fifty newly cleared plates can cover the entire gap,
  // but a single held plate keeps the immediate offer at 399.
  const job={type:'a',qty:50,held:0,mins:15,at:915}
  assert.equal(solve({...p,jobs:[job]}).max,400)
  assert.equal(solve({...p,jobs:[{...job,held:1}]}).max,399)
})

test('independent QR reader recovers the packing list and the link without network access',()=>{
  function scan(payload){
    const q=qrFor(payload),n=q.getModuleCount(),side=(n+8)*5
    const image=new Uint8ClampedArray(side*side*4).fill(255)
    for(let i=0;i<side;i++)for(let j=0;j<side;j++){
      const x=Math.floor(i/5)-4,y=Math.floor(j/5)-4
      if(x>=0&&y>=0&&x<n&&y<n&&q.isDark(y,x)){
        const index=(j*side+i)*4
        image.fill(0,index,index+3)
      }
    }
    return jsQR(image,side,side)?.data
  }
  for(const p of [tenMinutes(),arriving(tenMinutes(),[3,4,5],891),bengaluru(),carterton()]){
    const v=displayPlan(p,lookup(p),'later')
    const text=paperText(unpackDesk(v.token))
    const previous=Object.getOwnPropertyDescriptor(globalThis,'location')
    try{
      globalThis.location=new URL('file:///offline/Second-Sitting.html')
      assert.equal(privatePage(),true)
      assert.equal(deskLink(v),null)
      globalThis.location=new URL('http://127.0.0.1:3201/#reordered')
      assert.equal(privatePage(),true)
      assert.equal(scan(text),text)
      globalThis.location=new URL('https://example.org/#classic')
      assert.equal(privatePage(),false)
      assert.equal(plannerLink(v),'https://example.org/'+planFragment(v))
      const link=deskLink(v)
      assert.equal(link,'https://example.org/desk#'+v.token)
      assert.equal(scan(link),link)
    }finally{
      if(previous)Object.defineProperty(globalThis,'location',previous)
      else delete globalThis.location
    }
    assert.ok(!text.includes('https:'))
  }
})
test('input limits reject oversized counts, duplicate crate IDs, invalid times and corrupt plans',()=>{
  const p=tenMinutes()
  for(const invalid of [{qty:10000},{qty:0},{a:-1},{jobs:[...p.jobs,...p.jobs]},{extra:'unknown'},{orders:[]},{need:'either'},{now:941}]){
    assert.throws(()=>solve({...p,...invalid}))
  }
  assert.throws(()=>inspect(p,[0,1,2,3,4,5,5]))
  assert.throws(()=>decode(encode(p)+'a'))
  assert.throws(()=>decode('A'.repeat(951)))
  assert.throws(()=>unpackDesk('anonymous'))
})
