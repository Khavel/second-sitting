import fs from 'node:fs'
import {slipFor} from '../../scripts/takeover-aid.mjs'
import {receiveShift} from '../../src/checkpoint.mjs'
import {recover,queueChoices,shelfBrief} from '../../src/recovery.mjs'
import {hh,tag} from '../../src/model.mjs'
const read=name=>JSON.parse(fs.readFileSync(new URL('../'+name+'.json',import.meta.url)))
const base=read('packets'),map=read('allocation'),cases=read('shifts')
const results=cases.map(c=>{
  const {manifest,done}=receiveShift(slipFor(c))
  const s=recover(manifest,done,{kind:'shelf',a:c.count[0],b:c.count[1],at:c.restart})
  const options=queueChoices(s)
  const cue=options.length?options.map(q=>q.name+' | ready '+hh(q.ready)+' | '+q.margin+' min spare | '+q.swaps+' adjacent swaps | '+q.stock+' at deadline | '+q.queue):shelfBrief(s)
  const record=option=>option&&option.ready!==undefined?{ids:option.steps.map(r=>tag(manifest.p,r.id)),swaps:option.swaps,ready:option.ready}:null
  return {cue,few:record(s.onTime),early:record(s.early)||record(s.onTime)}
})
const list=Object.keys(map)
let seed=827143
for(let i=list.length-1;i>0;i--){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const j=seed%(i+1)
  ;[list[i],list[j]]=[list[j],list[i]]
}
const packets={},allocation={}
for(const [i,id] of list.entries()){
  const label='R'+String(i+1).padStart(2,'0')
  const spec=map[id]
  allocation[label]=id
  let k=0
  const txt=base[id].replaceAll(id,label).replace(/Decision support:\n[\s\S]*?(?=\n\n|\n?$)/g,()=> 'Decision support:\n'+results[spec.cases[k++]].cue.join('\n'))
  if(k!==(spec.aid?3:0))throw Error('Incorrect number of decision cards')
  packets[label]=txt
  if(process.argv.includes('--packets'))fs.writeFileSync(label+'.txt',txt)
}
for(const [file,x] of Object.entries({packets,allocation,policies:results})){
  const out=new URL(file+'.json',import.meta.url),s=JSON.stringify(x,null,2)+'\n'
  if(process.argv.includes('--packets'))fs.writeFileSync(out,s)
  else if(fs.readFileSync(out,'utf8').replaceAll('\r\n','\n')!==s)throw Error('Mismatch in '+file)
}
