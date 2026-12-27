import {encode} from './model.mjs'

// A shelf calculation under explicit assumptions. No timing, stockout or
// overlap is attributed to the organisations. A changed input loses its label.
export const fieldSources={
  glasses:'https://changestarted.com/crockery-bank-for-everyone-a-free-initiative-by-sameera-satija/',
  manly:'https://www.goulburn.nsw.gov.au/files/content/public/v/28/services/waste-management/commercial-event-waste/wastewise-events-guide-nsw.pdf#page=66'
}
export function fieldPlan(name){
  if(name==='manly')return {v:1,kind:'sets',now:720,a:2386,b:0,qty:400,need:'a',
    orders:[{time:720,a:2000,b:0}],jobs:[]}
  if(!['glasses','fourth'].includes(name))throw Error('Choose a published example.')
  const third=name==='glasses'
  return {v:1,kind:'sets',now:540,a:0,b:100,qty:third?30:11,need:'b',
    orders:Array.from({length:third?2:3},()=>({time:540,a:0,b:30})),jobs:[]}
}
const signatures=new Map(['glasses','fourth','manly'].map(name=>[encode(fieldPlan(name)),name]))
export const fieldKey=p=>!p.jobs.length&&signatures.get(encode(p))||null
export const fieldStories={
  glasses:'A bank bought 100 steel glasses. Two groups have reserved 30 each. Can a third take another 30 in the same window?',
  fourth:'Three groups have reserved 90 of 100 tumblers. A fourth asks for 11. That new request is invented.',
  manly:'One supplier returned 2,386 plates by Sunday morning. Suppose 2,000 are reserved. Can we promise 400 more at noon?'
}
