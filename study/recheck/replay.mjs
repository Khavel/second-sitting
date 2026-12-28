import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {readRegister,checkRegister,revisit,queueNumbers} from '../../src/register.mjs'
import {packDesk,unpackDesk,countDesk} from '../../src/handoff.mjs'
const cases=JSON.parse(readFileSync(new URL('../import/cases.json',import.meta.url)))
const fixes=['D3=157','F7=9','STOP','D2=106','-','G5=14','E2=48','F8=6','STOP','-','B4=13:15','C3=183']
for(const [i,{csv}] of cases.entries()){
  const fix=fixes[i]
  if(fix==='STOP')continue
  const rows=readRegister(csv)
  if(fix!=='-')rows[Number(fix[1])-2][fix.charCodeAt(0)-65]=fix.slice(3)
  const original=checkRegister(rows)
  assert.equal(original.order.length,7)
  for(let k=0;k<7;k++)for(const additional of [1,5,9]){
    const next=structuredClone(rows)
    next[k+2][5]=String(Number(next[k+2][5])+additional)
    const result=checkRegister(next),delta=revisit(original,result)
    assert.ok(delta)
    const [before,after]=[original,result].map(queueNumbers)
    let events=0
    if(result.offer>0){
      const slip=unpackDesk(packDesk(result.plan,after[6],result.plan.now,result.offer))
      for(let pos=1;pos<=slip.events.length;pos++){
        countDesk(slip,pos)
        events++
      }
    }
    console.log(JSON.stringify({register:i+1,crate:k+1,additional,delta,before,after,events}))
  }
}
