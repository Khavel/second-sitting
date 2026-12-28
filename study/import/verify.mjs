import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {checkRegister,readRegister,revisit} from '../../src/register.mjs'
const read=n=>fs.readFileSync(new URL(n,import.meta.url),'utf8')
const cases=JSON.parse(read('cases.json'))
const calls=[...'KLMNRSTU'].flatMap(p=>read('calls-'+p+'.jsonl').trim().split(/\r?\n/).map(x=>JSON.parse(x)))
const lines=['case,raw,originalQueue,repairedSameQueue,replanned']
for(const event of calls){
  const {packet,case:no,changes,id,result}=event
  const args=['run.cjs',packet,String(no),changes]
  if('KLMN'.includes(packet))args.push(...result.map(r=>r.order))
  const replay=execFileSync(process.execPath,args,{cwd:new URL('.',import.meta.url),env:{...process.env,REGISTER_RECORD:'no'}})
  assert.deepEqual(JSON.parse(replay),event)
  if('RSTU'.includes(packet)){
    const r=readRegister(cases[id-1].csv)
    const raw=checkRegister(r)
    if(changes!=='-'){
      const [cell,value]=changes.split('=')
      r[Number(cell.slice(1))-2][cell.charCodeAt(0)-65]=value
    }
    const plan=checkRegister(r),delta=revisit(raw,plan)
    lines.push([id,raw.offer??'invalid',raw.order?.join('')??'',delta?.same??'',plan.offer].join(','))
  }
}
console.log(calls.length+' calls reproduced')
console.log(lines.join('\n'))
