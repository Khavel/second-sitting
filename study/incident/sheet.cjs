'use strict'
const fs = require('node:fs')
const path = require('node:path')
const X = require('xlsx')
const calc = require('xlsx-calc')
const template = fs.readFileSync(path.join(__dirname, '../release/Prepared.xlsx'))

module.exports = function incident(plan, q) {
  if (!Array.isArray(plan) || plan.length !== 5 ||
      ![[120,180,60],[140,210,50],[166,240,46]].some(([stock,firm,qty]) =>
        q === qty && [stock,firm,930,890,20].every((v,i) => plan[i] === v))) {
    throw new RangeError('Expected a prepared incident plan and packed quantity')
  }
  const wb = X.read(template, {type:'buffer'})
  const s = wb.Sheets.Shift
  function put(k,v) { s[k] = {t:'n',v} }
  function formula(k,f) { s[k] = {t:'n',f} }
  function get(k) {
    if (s[k].t !== 'n' || !Number.isSafeInteger(s[k].v)) throw Error('Check Shift!' + k)
    return s[k].v
  }
  // Start after reservation and packing. The other desk is empty.
  ;[...plan,840,60].forEach((value,i) => put('ABCDEFG'[i]+2,value))
  put('J2',2)
  put('K2',q)
  for (const k of ['B10','C10','D10']) put(k,q)
  for (const k of ['C14','D14','E14','F14','G14']) put(k,0)

  // Existing D5:D7 are completion minutes for the first 1, 2 or 3 crate
  // pairs. E5:E7 count those that finish by the current commitment.
  for (const [k,v] of Object.entries({
    H4:'Need', I4:'Short', J4:'Earliest', K4:'Offer',
    K19:'Delay', L19:'Consent', I22:'Next ETA', J22:'Next due'
  })) s[k] = {t:'s',v}
  formula('H5','MAX(0,B2+B10+B11+H10+H11-A2)')
  formula('I5','MAX(0,H5-G2*SUM(E5:E7))')
  formula('J5','IF(H5<=G2,D5,IF(H5<=2*G2,D6,IF(H5<=3*G2,D7,0)))')
  formula('K5','IF(I5>0,IF(J5<=1020,J5,0),0)')

  // Reuse the template's issue, reduction, stale and next-row machinery.
  // Narrow cancellation to complete release of independently rechecked pairs.
  formula('K20','IF(F14=0,IF(E14>D2,IF(E14<=960,0,7),7),7)')
  formula('L20','IF(F14=1,IF(K5>0,IF(E14=K5,0,7),7),7)')
  formula('J20','IF(J2>=64,7,IF(C14=12,K20,IF(C14=13,L20,' +
    'IF(C14=3,IF(MAX(I5,E14,F14)=0,C20,7),' +
    'IF(C14=8,IF(E14=0,IF(F14=B17,E20,7),7),7)))))')
  formula('I23','IF(F20=0,IF(C14=12,E14,D2),D2)')
  formula('J23','IF(F20=0,IF(C14=13,E14,C2),C2)')
  calc(wb)

  function snapshot(status) {
    return {rev:get('J2'),eta:get('D2'),due:get('C2'),reserved:get('B10'),
      issued:get('E10'),held:get('H10'),short:get('I5'),next:get('K5'),status}
  }
  function apply(event) {
    const {rev,op,a=0,b=0,desk=0} = event || {}
    if (desk !== 0 || ![rev,op,a,b].every(Number.isSafeInteger) ||
        rev<0 || rev>100 || ![3,8,12,13].includes(op) || b<0 || b>240 ||
        a<(op===12 ? 840 : op===13 ? 880 : 0) ||
        a>(op===12 ? 960 : op===13 ? 1020 : 240)) return snapshot('blocked')
    ;[rev,op,desk,a,b].forEach((v,i) => put('BCDEF'[i]+14,v))
    calc(wb)
    const result = get('F20')
    if (result !== 0) return snapshot(result===5 ? 'stale' : 'blocked')
    // No yield between revision check and commit. Read all outputs before writing.
    const dest = ['J2','D2','C2',...'BCDEFGH'.split('').map(c=>c+10)]
    const values = ['G20','I23','J23',...'BCDEFGH'.split('').map(c=>c+23)].map(get)
    dest.forEach((k,i)=>put(k,values[i]))
    calc(wb)
    return snapshot('ok')
  }
  return {apply,view:()=>snapshot('read')}
}

if (require.main === module) {
  const assert = require('node:assert/strict')
  // Reference independent of worksheet arithmetic. Enumerate the 35 possible
  // orders, retaining the best completed count and first feasible minute.
  function oracle(eta,due,need) {
    let best=0, first=Infinity
    function visit(p,c,t) {
      const pairs = 60*Math.min(p,c)
      if (t<=due) best=Math.max(best,pairs)
      if (pairs>=need) first=Math.min(first,t)
      if (p<4) visit(p+1,c,t+20)
      if (c<3) visit(p,c+1,Math.max(t,eta)+20)
    }
    visit(0,0,840)
    return {short:Math.max(0,need-best),next:best<need && first<=1020 ? first : 0}
  }
  for (const [stock,firm,q] of [[120,180,60],[140,210,50],[166,240,46]]) {
    const make=()=>module.exports([stock,firm,930,890,20],q)
    const book=make()
    assert.deepEqual(book.view(),{rev:2,eta:890,due:930,reserved:q,issued:0,held:0,short:0,next:0,status:'read'})
    function reject(book,op,a,b,rev=book.view().rev,status='blocked') {
      const before=book.view()
      assert.deepEqual(book.apply({rev,op,a,b}),{...before,status})
      assert.deepEqual(book.view(),before)
    }
    reject(book,13,930,1)
    reject(book,12,890)
    reject(book,12,901,1)
    reject(book,12,961)
    reject(book,12,900.5)
    reject(book,3,1)
    reject(book,3,0,1)
    for (let eta=891;eta<=960;eta++) {
      const before=book.view()
      const current=book.apply({rev:before.rev,op:12,a:eta})
      if (before.rev===64) {
        assert.deepEqual(current,{...before,status:'blocked'})
        break
      }
      assert.deepEqual(current,{...before,...oracle(eta,930,firm+q-stock),rev:before.rev+1,eta,status:'ok'})
    }
    for (const eta of [891,900,910,911,930,960]) {
      const yes=make(), no=make()
      const risk=oracle(eta,930,firm+q-stock)
      for (const scenario of [yes,no]) {
        assert.deepEqual(scenario.apply({rev:2,op:12,a:eta}),{...make().view(),...risk,eta,rev:3,status:'ok'})
        reject(scenario,3,0,0,2,'stale')
        reject(scenario,3)
        reject(scenario,13,risk.next,0)
        reject(scenario,13,risk.next-1,1)
        reject(scenario,13,risk.next+1,1)
        reject(scenario,8,0,q-1)
        reject(scenario,8,1,q-1)
      }
      assert.deepEqual(yes.apply({rev:3,op:13,a:risk.next,b:1}),{...yes.view(),rev:4,due:risk.next,short:0,next:0,status:'ok'})
      reject(yes,13,risk.next,1)
      assert.equal(yes.apply({rev:4,op:3}).issued,q)
      reject(yes,3)
      reject(yes,8,0,q)
      assert.deepEqual(no.apply({rev:3,op:8,b:q}),{...no.view(),...oracle(eta,930,firm-stock),rev:4,reserved:0,status:'ok'})
      reject(no,3)
      reject(no,8,0,q)
    }
    const race=make()
    race.apply({rev:2,op:12,a:902})
    race.apply({rev:3,op:12,a:905})
    reject(race,13,942,1,3,'stale')
    reject(race,13,942,1)
    assert.equal(race.apply({rev:4,op:13,a:945,b:1}).status,'ok')
    assert.equal(race.apply({rev:5,op:12,a:906}).next,946)
    reject(race,3)
  }
  console.log('PASS · three packed plans, exhaustive crate orders, delay bounds, consent, cancellation, issue, stale and revision limit')
}
