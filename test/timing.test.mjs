import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compareNotice} from '../src/timing.mjs'
import {tag} from '../src/model.mjs'
import {noticeView} from '../src/paint.mjs'
import {packDesk,unpackDesk,countDesk} from '../src/handoff.mjs'
import {revise} from '../src/recovery.mjs'
import {incidentIndex,matchingLines,writeIndex,readIndex} from '../src/incidents.mjs'
const text=name=>readFileSync(new URL('../evidence/'+name+'.csv',import.meta.url),'utf8')

test('a report before work and a recount at 14:30 differ only in which work is locked',()=>{
  const c=compareNotice(5403)
  assert.equal(c.p.qty,60)
  assert.equal(c.first.time,870)
  assert.equal(c.first.b,60)
  assert.equal(c.category,'earlyOnly')
  assert.deepEqual(c.startView.cleared.map(t=>tag(c.p,t.id)),['P1','P2','T2','T3'])
  assert.deepEqual(c.afterView.cleared.map(t=>tag(c.p,t.id)),['P1','T1','P2','T2'])
  assert.deepEqual(c.startView.stock,{a:180,b:180})
  assert.deepEqual(c.afterView.stock,{a:180,b:179})
  const m=unpackDesk(packDesk(c.flagged,c.early.pick.ids,840,60))
  assert.equal(m.events.find(r=>r.id===c.first.id&&r.why==='release').b,59)
  assert.equal(m.events.filter(r=>r.why==='release').reduce((n,r)=>n+r.b,0),179)
  assert.equal(c.late.stock.b,119)
  const postponed=revise(c.late,'later')
  assert.equal(postponed.events.find(r=>r.why==='firm').time,915)
  assert.deepEqual(countDesk(m,m.events.length),countDesk(postponed,postponed.events.length))
})

test('the comparison can also show no gain, enough time to reorder or unavoidable shortages',()=>{
  for(const [line,category,early,late] of [[2,'unchanged',true,true],[2433,'either',true,true],[152,'neither',false,false],[5403,'earlyOnly',true,false]]){
    const c=compareNotice(line)
    assert.deepEqual([c.category,c.atStart,c.atCheck],[category,early,late])
    const panel=noticeView(c,{earlyOnly:180,issued:2882})
    assert.equal((panel.match(/Needs help/g)||[]).length,Number(!early)+Number(!late))
    assert.ok(panel.includes('noticeDesk-'+line))
    assert.ok(panel.includes('noticePlan-'+line))
  }
  assert.throws(()=>compareNotice(9602))
})

test('the mobile case index is reversible and every early-only case is available on the desk',()=>{
  const index=incidentIndex(text('shift-replay'),text('spare-options'),9600)
  for(const s of [index.short1,index.late5,'aa...r..SSDDraw','x','', '.'.repeat(9600)]){
    assert.equal(readIndex(writeIndex(s)),s)
  }
  const lines=text('early-count').trim().split(/\r?\n/).slice(1).map(r=>r.split(','))
  const group=v=>lines.filter(r=>r.at(-1)===v)
  assert.deepEqual(group('earlyOnly').map(r=>Number(r[0])),matchingLines(index.short1,'dD'))
  assert.equal(group('either').length+group('earlyOnly').length,244)
  assert.equal(group('unchanged').length,1702)
  assert.equal(group('neither').length,936)
  assert.equal(new Set(lines.map(r=>r[0])).size,2882)
})
