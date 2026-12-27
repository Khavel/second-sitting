import {strict as assert} from 'node:assert'
import {readFile,writeFile} from 'node:fs/promises'
import {parseClock,hh,tag} from '../src/model.mjs'
import {gridPlan,gridValues} from '../src/grid.mjs'
import {trialShift} from '../src/checkpoint.mjs'
import {compareNotice} from '../src/timing.mjs'
import {solve} from '../src/solver.mjs'
import {unpackDesk,packDesk,countDesk} from '../src/handoff.mjs'
import {recover,revise,proposedOrder} from '../src/recovery.mjs'

// A second question on the existing grid. Select every row where the full
// request fits. Use the same starting order as the interactive comparison.
// Work through the first approved queue until the first tumbler crate.
// Apply one of two separate incidents to that point, never both.
const folder=new URL('../evidence/',import.meta.url)
const ref=await readFile(new URL('grid.csv',folder),'utf8')
const input=ref.trim().split(/\r?\n/).slice(1)
const rows=['grid_line,incident,restart_time,checked_plates,checked_tumblers,unchanged_queue_gap,minimum_extra_pieces,agreed_minutes_without_spares,action']
const choices=['grid_line,incident,restart_time,rank,extra_plates,extra_tumblers,total_extra,queue,first_ready']
const noticeRows=['grid_line,reported_at,discovered_at,short_crate,extra_sets_issued,sets_booked,deadline,planned_queue,early_queue,early_max_sets_now,early_full_loan,on_time_after_discovery,comparison']
const noticeCounts={unchanged:0,either:0,earlyOnly:0,neither:0}
const counts={}
for(const [i,row] of input.entries()){
  const [a,n,k,when,back,m,,,,,possible]=row.split(',')
  assert.deepEqual(gridValues(i+2),[+a,+n,+k,parseClock(when),parseClock(back),+m])
  if(possible!=='1')continue
  const p=gridPlan([+a,+n,+k,parseClock(when),parseClock(back),+m])
  const optimum=solve(p)
  assert.ok(optimum.pick.max>=p.qty)
  const slip=unpackDesk(packDesk(p,optimum.pick.ids,p.now,p.qty))
  const done=slip.events.findIndex(r=>r.why==='release'&&r.b>0)
  const first=slip.events[done],due=p.orders[0].time
  assert.ok(done>1&&first.time<=due&&slip.events[1].why==='extra')
  for(const [name,change] of [['late5',{kind:'delay',at:first.start+5}],['short1',{kind:'count',qty:59}]]){
    const c=counts[name]??={checked:0,unchanged:0,reordered:0,needsHelp:0,canDefer:0,needsStock:0,alternativeMix:0,largerAlternative:0}
    c.checked++
    const trial=trialShift('trial.'+(i+2)+'.'+name)
    assert.equal(trial.manifest.key,slip.key)
    assert.equal(trial.done,done)
    assert.deepEqual(trial.change,change)
    const s=recover(slip,done,change)
    assert.equal(s.pickups.length,1)
    assert.equal(s.pickups[0].why,'firm')
    const left=s.ids.map(id=>p.jobs[id])
    // All remaining crates are now present, each with 60 pieces and the
    // same work time. Count slots, then try all plate/tumbler splits of
    // those slots. This independent bound does not search permutations.
    assert.ok(left.every(j=>j.at<=s.from&&j.qty===60&&!j.held&&j.mins===+m))
    const plates=left.filter(j=>j.type==='a').length
    const tumblers=left.length-plates
    const slots=Math.min(left.length,Math.floor((due-s.from)/+m))
    const lack=(qty,batches)=>Math.max(0,+k-qty-60*batches)
    const gap=x=>lack(s.stock.a,x)+lack(s.stock.b,slots-x)
    const printed=gap(left.slice(0,slots).filter(j=>j.type==='a').length)
    const supplies=new Map()
    let best=Infinity
    for(let x=Math.max(0,slots-tumblers);x<=Math.min(slots,plates);x++){
      best=Math.min(best,gap(x))
      const combo=[lack(s.stock.a,x),lack(s.stock.b,slots-x)]
      supplies.set(combo.join('/'),combo)
    }
    // At a single deadline a split can only help if another split doesn't
    // require fewer pieces of one kind and no more of the other.
    const all=[...supplies.values()]
    const useful=all.filter(([a,b])=>!all.some(([x,y])=>x<=a&&y<=b&&(x<a||y<b)))
    assert.deepEqual(s.options.map(o=>[o.backup.a,o.backup.b].join('/')).sort(),
      useful.map(pair=>pair.join('/')).sort())
    if(useful.length>1)c.alternativeMix++
    if(useful.some(([x,y])=>x+y>best))c.largerAlternative++
    for(const [rank,option] of s.options.entries()){
      const plan=revise(s,'onTime',option.backup)
      assert.deepEqual(proposedOrder(s,option.backup).events,plan.events)
      assert.deepEqual(plan.ids.slice(plan.ids.length-s.ids.length),option.steps.map(r=>r.id))
      countDesk(plan,plan.events.length)
      if(useful.length>1){
        const {a,b}=option.backup
        const queue=option.steps.map(r=>tag(p,r.id)).join(' ')
        choices.push([i+2,name,hh(s.from),rank+1,a,b,a+b,queue,hh(option.steps[0].time)].join(','))
      }
    }
    const needA=Math.ceil(lack(s.stock.a,0)/60),needB=Math.ceil(lack(s.stock.b,0)/60)
    const delay=needA>plates||needB>tumblers?null:Math.max(0,s.from+(needA+needB)*+m-due)
    assert.ok(s.onTime)
    assert.equal(s.onTime.backup.a+s.onTime.backup.b,best)
    assert.equal(s.later?.delay??null,delay||null)
    assert.equal(s.later? s.later.pickup.why:'firm','firm')
    for(const choice of s.later?['onTime','later']:['onTime']){
      const v=revise(s,choice)
      assert.equal(v.time,p.now)
      assert.equal(v.n,p.qty)
      countDesk(v,v.events.length)
    }
    const action=!printed?'unchanged':!best?'reordered':delay?'canDefer':'needsStock'
    if(name==='short1'){
      const notice=compareNotice(i+2)
      assert.equal(notice.slip.key,slip.key)
      assert.equal(notice.first.id,first.id)
      assert.equal(notice.atCheck,!best)
      const covered=({stock})=>stock.a>=p.orders[0].a&&stock.b>=p.orders[0].b
      assert.equal(covered(notice.startView),notice.atStart)
      assert.equal(covered(notice.afterView),notice.atCheck)
      assert.equal(notice.afterView.cleared.find(r=>r.id===first.id)?.b,59)
      assert.equal(notice.flagged.jobs[first.id].held,1)
      assert.equal(notice.p.jobs[first.id].held,0)
      assert.equal(notice.category==='unchanged',!printed)
      // Independent early capacity bound. Two full tumbler crates can
      // cover 120. All three can supply 179. Check usable slots as well.
      const needed=Math.max(0,Number(k)+p.qty-p.a)
      const kMax=Math.min(3,Math.floor((due-p.now)/(2*Number(m))),Math.floor((due-parseClock(back))/Number(m)))
      const available=Math.min(179,60*kMax)
      assert.equal(notice.atStart,needed<=available)
      const margin=p.a+available-p.orders[0].a
      assert.equal(notice.early.max,margin<0?-1:Math.min(p.a,margin))
      assert.equal(notice.category==='earlyOnly',action==='canDefer')
      noticeCounts[notice.category]++
      const queue=ids=>ids.map(id=>tag(p,id)).join(' ')
      noticeRows.push([i+2,hh(p.now),hh(first.time),tag(p,first.id),p.qty,+k,hh(due),
        queue(notice.planned),queue(notice.early.pick.ids),notice.early.max,+notice.atStart,
        +notice.atCheck,notice.category].join(','))
    }
    c[action]++
    if(best)c.needsHelp++
    rows.push([i+2,name,hh(s.from),s.stock.a,s.stock.b,printed,best,delay??'unavailable',action].join(','))
  }
}
for(const c of Object.values(counts)){
  assert.equal(c.checked,2882)
  assert.equal(c.unchanged+c.reordered+c.needsHelp,c.checked)
  assert.equal(c.canDefer+c.needsStock,c.needsHelp)
}
assert.equal(rows.length,5765)
assert.equal(noticeRows.length,2883)
assert.deepEqual(noticeCounts,{unchanged:1702,either:64,earlyOnly:180,neither:936})
assert.deepEqual([counts.late5.alternativeMix,counts.short1.alternativeMix],[273,18])
assert.deepEqual([counts.late5.largerAlternative,counts.short1.largerAlternative],[0,18])
console.log('Two separate stress tests. No frequencies are inferred.')
console.log(JSON.stringify(counts,null,2))
console.log('Same missing piece, by time of discovery',noticeCounts)
for(const [file,data] of [['shift-replay.csv',rows],['spare-options.csv',choices],['early-count.csv',noticeRows]]){
  const output=data.join('\n')+'\n'
  const dest=new URL(file,folder)
  console.log(file+': '+(data.length-1)+' records')
  if(process.argv.includes('--csv'))await writeFile(dest,output)
  else assert.ok(output===(await readFile(dest,'utf8')).replaceAll('\r\n','\n'),file+' has changed. Check the calculations and refresh deliberately.')
}
