export const hh = t => String(Math.floor(t%1440/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')+(t>=1440?' +1':'')
export const parseClock = s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s)?Number(s.slice(0,2))*60+Number(s.slice(3)):NaN
export const kinds = {
  sets: {a:'plates',b:'tumblers',A:'Plate',B:'Tumbler',letters:'PT',title:'Bengaluru', href:'https://www.letsbethechange.in/cutlery-bank'},
  cups: {a:'small cups',b:'large cups',A:'Small cup',B:'Large cup',letters:'SL',title:'Carterton',href:'https://enviroschools.org.nz/creating-change/stories/waste-free-fundraising-habits-at-south-end-school/'}
}
export const piece = (p,type,n) => n===1?kinds[p.kind][type.toUpperCase()].toLowerCase():kinds[p.kind][type]
export const unit = (p,n) => p.need==='pair'?(n===1?'set':'sets'):p.need==='either'?(n===1?'cup':'cups'):piece(p,p.need,n)
export const tag = (p,i) => {
  const x = p.jobs[i].type
  return kinds[p.kind].letters[x==='a'?0:1]+p.jobs.slice(0,i+1).filter(j=>j.type===x).length
}
const job=(type,qty,at,mins)=>({type,qty,at,mins,held:0})
// These are illustrative counts. Neither organisation supplied transaction data.
export function bengaluru(){
  return {v:1,kind:'sets',now:840,a:120,b:120,qty:60,need:'pair',
    orders:[{time:930,a:240,b:240}],
    jobs:[...Array.from({length:4},()=>job('a',60,840,15)),...Array.from({length:3},()=>job('b',60,885,15))]}
}
// A row from the published sensitivity grid. The listed rule keeps the
// station occupied and picks the scarcer available item (plates win ties).
export function tenMinutes(){
  const p=bengaluru()
  p.orders=[{time:930,a:180,b:180}]
  p.jobs.push(p.jobs.splice(3,1)[0])
  p.jobs=p.jobs.map(j=>({...j,mins:20,at:j.type==='a'?840:890}))
  return p
}
export function carterton(){
  return {v:1,kind:'cups',now:720,a:20,b:30,qty:40,need:'either',
    orders:[{time:750,a:0,b:30}],
    jobs:[job('a',20,720,12),job('a',20,720,12),job('b',20,730,12)]}
}
// One reported inventory, two reported quantities. Their overlap, item
// mapping, times, ready counts and the new 450-set request are assumptions.
export const ecoReport='https://timesofindia.indiatimes.com/city/bengaluru/no-to-plasic-these-banks-lend-steel-cutlery-to-reduce-waste/articleshow/65447000.cms'
export function yelahanka(){
  return {v:1,kind:'sets',now:540,a:1000,b:2000,qty:450,need:'pair',
    orders:[{time:600,a:0,b:150},{time:780,a:600,b:0}],jobs:[]}
}
export const allIDs=p=>p.jobs.map((_,i)=>i)
export function validatePlan(p){
  const guard=(ok,message)=>{if(!ok)throw Error(message)}
  const shape=(obj,keys)=>obj && typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).sort().join(' ')===keys
  const int=(x,low=0,high=9999)=>Number.isInteger(x)&&x>=low&&x<=high
  guard(shape(p,'a b jobs kind need now orders qty v')&&p.v===1&&['sets','cups'].includes(p.kind),'This file is not a Second Sitting plan. Use a V1 export.')
  guard(int(p.now,0,1439),'Set a valid collection time today.')
  guard(int(p.a)&&int(p.b),'Enter 0 to 9,999 ready pieces for each type.')
  guard(int(p.qty,1,9999),'Request 1 to 9,999 places.')
  guard(['a','b',p.kind==='sets'?'pair':'either'].includes(p.need),'Choose the pieces each guest needs.')
  guard(Array.isArray(p.orders)&&p.orders.length>=1&&p.orders.length<=3,'Enter one to three confirmed pickups.')
  p.orders.forEach((o,i)=>{
    const label='Pickup '+(i+1)
    guard(shape(o,'a b time')&&int(o.time,p.now,1439),label+' must be at or after the request, on the same day.')
    guard(int(o.a)&&int(o.b)&&o.a+o.b>0,label+' needs 1 or more pieces, up to 9,999 per type.')
  })
  guard(Array.isArray(p.jobs)&&p.jobs.length<=8,'Use up to eight crates.')
  p.jobs.forEach((j,i)=>{
    const label='Crate '+(i+1)
    guard(shape(j,'at held mins qty type')&&['a','b'].includes(j.type),label+' needs a valid type.')
    guard(int(j.qty,1,9999)&&int(j.held,0,j.qty),label+' needs 1 to 9,999 pieces. The held count cannot exceed the crate size.')
    guard(int(j.at,p.now,1439),label+' needs an arrival at or after the request. Enter the request time for crates already here.')
    guard(int(j.mins,1,90),label+' needs a whole number of minutes from 1 to 90.')
  })
  return p
}
export function validOrder(p,ids){
  if(!Array.isArray(ids)||ids.length!==p.jobs.length||new Set(ids).size!==ids.length||
      ids.some(i=>!Number.isInteger(i)||i<0||i>=ids.length))throw Error('Include every crate exactly once.')
  return ids
}
export function moved(p,ids){
  return {...p,jobs:validOrder(p,ids).map(i=>p.jobs[i])}
}
export function arriving(p,ids,minute){
  return validatePlan({...p,jobs:p.jobs.map((j,i)=>ids.includes(i)?{...j,at:minute}:j)})
}
// Fixed schema and bounded numbers keep links short. There is no customer text.
export function encode(p){
  validatePlan(p)
  return btoa(JSON.stringify([p.v,p.kind,p.now,p.a,p.b,p.qty,p.need,
    p.orders.map(o=>[o.time,o.a,o.b]),p.jobs.map(j=>[j.type,j.qty,j.held,j.at,j.mins])])).replaceAll('/','_').replaceAll('+','-').replace(/=+$/,'')
}
export function decode(s){
  if(!/^[a-zA-Z0-9_-]{1,950}$/.test(s)) throw Error('Invalid plan link.')
  let x
  try {
    const [v,kind,now,a,b,qty,need,orders,jobs]=JSON.parse(atob(s.replaceAll('_','/').replaceAll('-','+')))
    x={v,kind,now,a,b,qty,need,orders:orders.map(([time,a,b])=>({time,a,b})),
      jobs:jobs.map(([type,qty,held,at,mins])=>({type,qty,held,at,mins}))}
  } catch {throw Error('This plan link is incomplete.')}
  validatePlan(x)
  if(encode(x)!==s)throw Error('This plan link contains unexpected data.')
  return x
}
