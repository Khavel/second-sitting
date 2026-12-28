import {writeFileSync as write} from 'node:fs'
import {solve,inspect} from '../../src/solver.mjs'
let seed=5748139
function rnd(n){seed=(1664525*seed+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
const hh=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
const cases=[]
for(const [i,mode] of [...'XXXXXX'].entries()){
 for(;;){
 const now=780,a=85+rnd(40),b=85+rnd(40),qty=33+rnd(35),orders=[{time:852+rnd(18),a:128+rnd(58),b:128+rnd(58)}]
 let jobs=Array.from({length:7},(_,i)=>({type:i%2?'a':'b',at:784+rnd(38),qty:31+rnd(37),held:rnd(6),mins:11+rnd(11)}))
 for(let i=6;i>0;i--){let j=rnd(i+1);[jobs[i],jobs[j]]=[jobs[j],jobs[i]]}
 const plan={v:1,kind:'sets',need:'pair',a,b,qty,now,orders,jobs}
 const r=solve(plan),n=Math.min(qty,r.max)
 if(n!==qty||n<15||n>Math.min(a,b)-10)continue
 const at=790+rnd(12),da=rnd(8),db=rnd(8)
 const restart={...plan,now:at,a:a-n-da,b:b-n-db,jobs:jobs.map(j=>({...j,at:Math.max(at,j.at)}))}
 const k=inspect(restart,r.pick.ids).max>=0?'K':solve(restart).max>=0?'M':'X'
 if(mode!=='C'&&mode!==k)continue
 const side='babaab'[i],other=side==='a'?'b':'a'
 const fits=(k,x)=>solve({...restart,[k]:restart[k]+x}).max>=0
 if(!fits(side,36)||!fits(other,65)||fits(side,3))continue
 let lo=4,hi=36
 while(lo<hi){const mid=lo+hi>>1;if(fits(side,mid))hi=mid;else lo=mid+1}
 const limit=lo+[3,-1,0,0,-2,5][i]
 const j=(i*3+1)%7,job=jobs[j],o=orders[0]
 const rows=[['Row','Time','Plates','Tumblers','Sets','Held','Minutes'],['Ready',hh(now),a,b,qty,'',''],['Pickup1',hh(o.time),o.a,o.b,'','',''],...jobs.map((x,h)=>['C'+(h+1),hh(x.at),x.type==='a'?x.qty:0,x.type==='b'?x.qty:0,'',h===j?(i%2===0?'':x.held+6):x.held,x.mins])]
 const csv=rows.map(r=>r.join(',')).join('\n')
 cases.push({id:i+1,csv,fix:'Signed amendment after import. C'+(j+1)+' held count is '+job.held+'. All other values confirmed.',plan,at,da,db,mode,side,limit})
 break
 }
}
write(new URL('cases.json',import.meta.url),JSON.stringify(cases,null,2)+'\n')
