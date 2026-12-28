// The desk re-solves the same single-station problem. Never substitute
// a demonstration for an incompatible shift or a later pickup.
export function handoffPlan({p,plan,r,when}){
  const [o]=p.orders, cups=p.jobs.filter(j=>j.type==='b'),at=cups[0]?.at,d=p.jobs[0]?.mins
  if(p.kind!=='sets'||p.need!=='pair'||p.now!==840||when!==840||p.a!==p.b||
    p.orders.length!==1||o.a!==o.b||p.jobs.length!==7||cups.length!==3||
    !p.jobs.every(j=>j.qty===60&&!j.held&&j.at===(j.type==='a'?840:at)&&j.mins===d)||
    p.a<60||p.a>240||o.a<60||o.a>360||o.time<880||o.time>1020||
    at<840||at>960||d<5||d>30||p.qty>240||plan.max<=0)return null
  return [p.a,o.a,o.time,at,d,p.qty,r.max]
}
