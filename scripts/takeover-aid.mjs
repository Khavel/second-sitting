import {readFile} from 'node:fs/promises'
import {packDesk,unpackDesk} from '../src/handoff.mjs'
import {carryShift,receiveShift} from '../src/checkpoint.mjs'
import {recover,shelfBrief} from '../src/recovery.mjs'
import {tag} from '../src/model.mjs'
const cases=JSON.parse(await readFile(new URL('../evidence/takeover-cases.json',import.meta.url)))
export function slipFor(c){
  const [a,b]=c.expected,now=c.start-10,qty=c.issued
  const jobs=[{type:'a',at:now,mins:10,qty:30,held:0},...Object.keys(c.jobs).sort().map(id=>{
    const [qty,mins,at]=c.jobs[id]
    return {type:id[0]==='T'?'b':'a',at,qty,mins,held:0}
  })]
  const p={v:1,kind:'sets',now,a:a+qty-30,b:b+qty,qty,need:'pair',jobs,orders:[{time:c.due,a:c.need,b:c.need}]}
  const ids=[0,...Object.keys(c.jobs).map(t=>jobs.findIndex((_,i)=>tag(p,i)===t))]
  return carryShift(unpackDesk(packDesk(p,ids,now,qty)),3)
}
export function aid(c){
  const {manifest,done}=receiveShift(slipFor(c))
  return shelfBrief(recover(manifest,done,{kind:'shelf',a:c.count[0],b:c.count[1],at:c.restart}))
}
if(process.argv.includes('--cards'))console.log(JSON.stringify(cases.map(aid)))
if(process.argv.includes('--links'))cases.forEach((c,i)=>console.log(i+1,'https://main.d1y5r7za0sxewu.amplifyapp.com/desk#carry='+slipFor(c)))
