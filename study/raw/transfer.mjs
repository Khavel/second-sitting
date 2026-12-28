import {readFileSync as read, writeFileSync as write} from 'node:fs'
import {checkRegister} from '../../src/register.mjs'
import {packDesk,unpackDesk} from '../../src/handoff.mjs'
import {carryShift,receiveShift} from '../../src/checkpoint.mjs'
import tools from './run.cjs'
import assert from 'node:assert/strict'
const get=f=>read(new URL(f,import.meta.url),'utf8').trim()
const put=(f,s)=>write(new URL(f,import.meta.url),s.trim()+'\n')
const cases=JSON.parse(get('cases.json')),passes={}
for(const row of get('opening.txt').split(/\r?\n/)){
 const [op,n,issued,order]=row.split(' '),id=Number(n),label='JKLMNO'['ABCDEF'.indexOf(op)]
 if(issued==='HOLD')continue
 const calls=get('calls-'+op+'.jsonl').split(/\r?\n/).map(x=>JSON.parse(x)).filter(x=>x.id===id)
 const raw=calls.at(-1).input
 const tested=calls.some(c=>c.input===raw&&c.result.some(r=>r.order===order&&r.offer===+issued))
 if(!tested)console.log('Untested final order. Retain for safety replay and flag for compliance.',op,id,order)
 assert.equal(tools.book(tools.rowsFor(raw),order).result.offer,+issued)
 const {plan}=checkRegister(tools.rowsFor(raw).slice(1))
 const m=unpackDesk(packDesk(plan,order.split('').map(i=>+i-1),plan.now,+issued))
 const token=carryShift(m,2)
 const {manifest,done}=receiveShift(token)
 assert.equal(done,2)
 assert.equal(manifest.events[1].why,'extra')
 assert.equal(manifest.n,+issued)
 const [time,a,b]=cases[id-1].restart
 const [,p,t]=cases[id-1].truth.split(',')
 const recount=[time,p-issued-a,t-issued-b]
 const pass={raw,order,issued:+issued,recount}
 if(label>='M')pass.token=token
 ;(passes[label]??={})[id]=pass
}
for(const [k,v] of Object.entries(passes))put(k+'.txt',Object.entries(v).map(([id,h])=>{
 const [,a,b,,due,p,t,...jobs]=h.raw.split(',')
 return 'SHIFT '+id+' / 13:00 school collected '+h.issued+' pairs. Original shelf '+a+' plates and '+b+' tumblers. No crate started.\nDue '+due+': '+p+' plates and '+t+' tumblers. Printed queue '+h.order+'.\n'+jobs.map((x,j)=>'C'+(j+1)+' '+x).join('\n')+'\nStation reopened '+h.recount[0]+'. New physical shelf after issue: '+h.recount[2]+' tumblers and '+h.recount[1]+' plates.'
}).join('\n\n'))
put('handover.json',JSON.stringify(passes,null,2))
