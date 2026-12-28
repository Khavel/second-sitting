const {calcFor}=require('./repeat.cjs')
const passes=require('./handover.json')
const assert=require('node:assert/strict')
const clock=t=>+t.slice(0,2)*60 + +t.slice(3)
async function gate(){
 for(const label of 'MNO')for(const [id,p] of Object.entries(passes[label])){
  const [,,,,due,P,T,...raw]=p.raw.split(',')
  const jobs=raw.map(x=>x.split('/')), [at,a,b]=p.recount
  let safe=0,tested=0
  function go(ids,t,x,y){
   if(!ids.length){tested++;safe+=Number(x>=+P&&y>=+T);return}
   for(const i of ids){
    const [when,kind,n,h,d]=jobs[i],end=Math.max(t,clock(when))+Number(d)
    const q=end<=clock(due)?n-h:0
    go(ids.filter(j=>j!==i),end,x+(kind==='P'?q:0),y+(kind==='T'?q:0))
   }
  }
  go([0,1,2,3,4,5,6],clock(at),a,b)
  const results=await calcFor(label,+id,p.recount.join(','),'',p)
  assert.equal(tested,5040)
  assert.equal(!!results[0].fits,safe>0)
  if(safe) for(const result of results){
   const [other]=await calcFor('J',+id,p.recount.join(','),result.order,p)
   assert(other.fits&&other.plates===result.plates&&other.tumblers===result.tumblers)
  }
  console.log(id,safe,tested,results[0].order||'HOLD')
 }
}
gate().catch(e=>{console.error(e);process.exitCode=1})
