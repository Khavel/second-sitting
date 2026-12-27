import {piece} from './model.mjs'

// A delivery is only a way to enter multiple identical crates. Individual
// checks stay separate and may run in different positions in the queue.
export function expandBatches(batches,now){
  if(!Array.isArray(batches)||batches.length>8)throw Error('Use up to eight crates across all deliveries.')
  const whole=(n,max)=>Number.isInteger(n)&&n>=1&&n<=max
  const jobs=[]
  for(const [i,row] of batches.entries()){
    const name='Delivery '+(i+1)
    if(!row||!['a','b'].includes(row.type))throw Error(name+' needs a piece type.')
    const {type,count,qty,at,mins}=row
    if(!whole(count,8)||jobs.length+count>8)throw Error('Use one to eight crates per delivery and no more than eight in total.')
    if(!Number.isInteger(at)||at<0||at>1439||at<now)throw Error(name+' must arrive at or after the request. For crates already here, use the request time.')
    if(!whole(qty,9999))throw Error(name+' needs 1 to 9,999 usable pieces per crate.')
    if(!whole(mins,90))throw Error(name+' needs 1 to 90 minutes per crate.')
    for(let n=0;n<count;n++)jobs.push({type,qty,held:0,at,mins})
  }
  return jobs
}
export function batchSummary(kind,rows,now){
  if(!rows.length)return 'No returns entered. Only ready stock will count.'
  const jobs=expandBatches(rows,now)
  const out=[]
  for(const type of ['a','b']){
    const n=jobs.reduce((sum,j)=>sum+(j.type===type?j.qty:0),0)
    if(n)out.push(n.toLocaleString('en-US')+' '+piece({kind},type,n))
  }
  const time=jobs.reduce((s,j)=>s+j.mins,0)
  return jobs.length+(jobs.length===1?' crate':' crates')+' · '+out.join(' + ')+' · '+time+' min of work, plus any waits.'
}
