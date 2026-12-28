import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {unpackDesk} from '../src/handoff.mjs'
import {registerKey,readRegister,registerExample as csv,checkRegister} from '../src/register.mjs'
import {tenMinutes} from '../src/model.mjs'
const check=s=>checkRegister(readRegister(s))
test('school template is the real school plan and changes the offer by one',()=>{
  assert.equal(readFileSync(new URL('../examples/Register.csv',import.meta.url),'utf8').trim(),csv)
  const {plan,offer,listed}=check(csv)
  assert.deepEqual(plan,tenMinutes())
  assert.equal(offer,60);assert.notEqual(offer,listed)
  assert.equal(check(csv.replace('180,180','180,181')).offer,59)
})
test('Excel paste, UTF-8 BOM, semicolon, quoted cells and reordered columns agree',()=>{
  for(const d of [',',';','\t']){
    const s='\uFEFF'+csv.split('\n').map(l=>l.split(',').reverse().map(v=>'"'+v+'"').join(d)).join('\r\n')+'\r\n'
    assert.deepEqual(check(s),check(csv))
  }
})
test('invalid input cannot yield a preview or a loan',()=>{
  for(const [a,b] of [['180,180','180,'],['180,180','180,=90+90'],['C2','C1'],['C7','C8'],['C6','Pickup2'],['14:50','13:50'],['15:30','25:12'],['120','-1'],['120','2.1'],['120','1e2'],['120','<b>'],['0,20','65,20'],['0,20',',20'],['0,20','0,91'],['60,0,,','60,1,,'],['60,0,,','0,0,,'],['60,0,,','60,0,1,'],['180,180','0,0'],['60,,','0,,']]){
    const x=check(csv.replace(a,b));assert.ok(x.issues.length,b);assert.equal(x.plan,undefined)
  }
  assert.match(check(csv.replace('180,180','180,')).issues[0].msg,/^D3 /)
})
test('rejects broken tables, duplicate headers, unbounded and binary data',()=>{
  for(const s of ['','PK\x03\x04',csv.replace('Held','Sets'),csv+'\n',csv+'\n\nX',csv.replace('C2,','C2,'+'x'.repeat(49)),csv.replace('C3','"C3'),csv.replace('C3','C,3'),csv.repeat(160)]){
    if(s===csv+'\n')assert.equal(check(s).offer,60)
    else assert.throws(()=>readRegister(s))
  }
})
test('one to three bookings, short shelf, eight crate limit and missing rows',()=>{
  const base=csv.split('\n').slice(0,3).join('\n')
  assert.equal(check(base).offer,null)
  assert.equal(check(base.replace('180,180','120,120')).offer,0)
  assert.equal(check(base+'\nPickup2,16:30,4,0,,,\nPickup3,17:15,0,20,,,').plan.orders.length,3)
  assert.equal(check(csv+'\nC8,14:00,1,0,,1,1').plan.jobs.length,8)
  assert.ok(check(csv+'\nC8,14:00,1,0,,0,1\nC9,14:00,1,0,,0,1').issues.length)
  assert.ok(check(csv.replace('Pickup1','C1')).issues.length)
})
test('every shift in the independent workload is classified before repairs',()=>{
  const cases=JSON.parse(readFileSync(new URL('../study/import/cases.json',import.meta.url)))
  assert.deepEqual(cases.map(({csv},i)=>check(csv).issues.length?i+1:null).filter(Boolean),[1,3,6,8,9,11])
})
test('clerk correction reprices the old queue separately from replanning',async()=>{
  const {heldExample,revisit}=await import('../src/register.mjs')
  const before=check(heldExample),after=check(heldExample.replace('46,,0,19','46,,9,19'))
  assert.deepEqual(revisit(before,after),{before:45,same:36,after:44})
  assert.equal(revisit(before,check(csv.replace('180,180','180,'))),null)
  assert.equal(revisit(check(csv.split('\n').slice(0,3).join('\n')),before),null)
})
test('the frozen study validator and solver adapter are unchanged',()=>{
  const get=(p,end)=>readFileSync(new URL(p,import.meta.url),'utf8').split(end)[0].trim()
  assert.equal(get('../src/register.mjs','import {tag}'),get('../study/import/frozen-register.mjs','export function openRegister'))
})

test('direct desk opening keeps the verified plan, sequence and actual loan',()=>{
  for(const s of [csv,csv.replace('180,180','180,181')]){
    const c=check(s),m=unpackDesk(registerKey(c))
    assert.deepEqual(m.p,c.plan)
    assert.deepEqual(m.ids.map(i=>i+1),c.order)
    assert.equal(m.n,c.offer)
  }
})
test('no desk token on an invalid register or empty offer',()=>{
  assert.equal(registerKey(check(csv.replace('180,180','180,'))),null)
  for(const offer of [null,0])assert.equal(registerKey({...check(csv),offer}),null)
})
