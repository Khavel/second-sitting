import {writeFileSync as write} from 'node:fs'
import {solve,inspect} from '../../src/solver.mjs'
let seed=20261229
function rnd(n){seed=(1664525*seed+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
const hh=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
const cases=[]
for(const [i,mode] of [...'CMXKMCKXMMXK'].entries()){
 for(;;){
 const now=780,a=85+rnd(40),b=85+rnd(40),qty=33+rnd(35),orders=[{time:852+rnd(18),a:128+rnd(58),b:128+rnd(58)}]
 let jobs=Array.from({length:7},(_,i)=>({type:i%2?'a':'b',at:784+rnd(38),qty:31+rnd(37),held:rnd(6),mins:11+rnd(11)}))
 for(let i=6;i>0;i--){let j=rnd(i+1);[jobs[i],jobs[j]]=[jobs[j],jobs[i]]}
 const plan={v:1,kind:'sets',need:'pair',a,b,qty,now,orders,jobs}
 const r=solve(plan),n=Math.min(qty,r.max)
 if(n<15||n>Math.min(a,b)-10)continue
 const at=790+rnd(12),da=rnd(8),db=rnd(8)
 const restart={...plan,now:at,a:a-n-da,b:b-n-db,jobs:jobs.map(j=>({...j,at:Math.max(at,j.at)}))}
 const k=inspect(restart,r.pick.ids).max>=0?'K':solve(restart).max>=0?'M':'X'
 if(mode!=='C'&&mode!==k)continue
 const j=(i*3+1)%7,job=jobs[j],o=orders[0]
 const data=[hh(now),a,b,qty,hh(o.time),o.a,o.b,...jobs.map(t=>[hh(t.at),t.type==='a'?'P':'T',t.qty,t.held,t.mins].join('/'))]
 const lines=jobs.map((x,h)=>'C'+(h+1)+' '+(x.type==='a'?'plates':'tumblers')+' '+x.qty+' gross, '+(h===j?(mode==='C'||i%2===0?'?':x.held+6):x.held)+' held, van '+hh(x.at)+', station '+x.mins+' min')
 const note=['Desk opens '+hh(now)+'. Ready '+a+' plates and '+b+' tumblers. School asks for '+(i===4?qty+4:qty)+' sets now.',
 'Signed booking '+hh(o.time)+', '+o.b+' tumblers and '+o.a+' plates.',
 ...[2,0,3,6,5,1,4].map(h=>lines[h]),'Clerk addendum. C'+(j+1)+(mode==='C'?' held count unreadable. No verified replacement available.':' held count confirmed as '+job.held+'.')+(i===4?' Corrected school request is '+qty+' sets.':'')].join('\n')
 cases.push({id:i+1,note,truth:mode==='C'?null:data.join(','),restart:[hh(at),da,db],stratum:mode})
 break
 }
}
write(new URL('cases.json',import.meta.url),JSON.stringify(cases,null,2)+'\n')
for(const [idx,p] of [...'ABC'].entries())write(new URL(p+'.txt',import.meta.url),cases.slice(idx*4,idx*4+4).map(x=>'SHIFT '+x.id+'\n'+x.note).join('\n\n')+'\n')
