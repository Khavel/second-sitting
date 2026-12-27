import {bengaluru,allIDs} from './model.mjs'

// Reconstruct the six inputs from a line in grid.csv. The separate sweep
// writes nested loops in this order. The replay compares all 9,600 rows.
export function gridValues(line){
  if(!Number.isInteger(line)||line<2||line>9601)throw Error('Choose a line from the simulation grid.')
  let index=line-2
  const dimension=(size,min,step)=>{
    const value=min+(index%size)*step
    index=Math.floor(index/size)
    return value
  }
  const minutes=dimension(3,10,5),arrival=dimension(10,855,5),deadline=dimension(5,900,15)
  const firm=dimension(4,180,30),qty=dimension(4,30,30),opening=dimension(4,60,30)
  return [opening,qty,firm,deadline,arrival,minutes]
}

// A deterministic sensitivity sweep, not a population or a field study.
// Equal cell weights have no empirical meaning. All cells, including cases
// that already break the protected booking, are retained in the output.
export function availableFirst(p){
  let pending=allIDs(p),t=p.now
  const stock={a:p.a,b:p.b},queue=[]
  while(pending.length){
    t=Math.max(t,Math.min(...pending.map(i=>p.jobs[i].at)))
    const ready=pending.filter(i=>p.jobs[i].at<=t)
    const byScarcity=(i,k)=>stock[p.jobs[i].type]-stock[p.jobs[k].type]||i-k
    const id=ready.sort(byScarcity)[0],job=p.jobs[id]
    queue.push(id)
    pending=pending.filter(i=>i!==id)
    // In this grid every collection consumes equal amounts of both types.
    // Subtractions leave the relative stock difference unchanged.
    stock[job.type]+=job.qty-job.held
    t+=job.mins
  }
  return queue
}

export function gridPlan(values,balanced=true){
  const [opening,qty,firm,deadline,arrival,minutes]=values
  const p=bengaluru()
  p.a=p.b=opening;p.qty=qty;p.orders=[{a:firm,b:firm,time:deadline}]
  for(const j of p.jobs){j.mins=minutes;if(j.type==='b')j.at=arrival}
  if(balanced)p.jobs=availableFirst(p).map(i=>p.jobs[i])
  return p
}
