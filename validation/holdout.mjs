import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const root=pathToFileURL(resolve(process.argv[2])+'/')
const {slipFor}=await import(new URL('scripts/takeover-aid.mjs',root))
const {receiveShift}=await import(new URL('src/checkpoint.mjs',root))
const {recover,queueChoices}=await import(new URL('src/recovery.mjs',root))
const {tag}=await import(new URL('src/model.mjs',root))

function evaluate(c){
  const {manifest,done}=receiveShift(slipFor(c))
  const s=recover(manifest,done,{kind:'shelf',a:c.count[0],b:c.count[1],at:c.restart})
  const due=s.pickups[0].time
  if(s.pickups.length!==1||due!==c.due||!s.printed.first)throw Error('Unexpected slip')
  const offered=queueChoices(s).length===2
  if(s.onTime.backup.a+s.onTime.backup.b>0){
    if(offered||s.early)throw Error('Offered a queue requiring spares')
    return null
  }
  const plan=p=>({queue:p.steps.map(r=>tag(manifest.p,r.id)),swaps:p.swaps,margin:due-p.ready})
  // Mirror the desk preview rule. This is a policy comparison, not a UI test.
  const preferEarly=!!s.early&&s.onTime.ready===due
  return {offered,five:plan(s.buffer??s.early??s.onTime),fewest:plan(s.onTime),default:plan(preferEarly?s.early:s.onTime),earliest:plan(s.early??s.onTime)}
}
process.stdout.write(JSON.stringify(JSON.parse(readFileSync(0,'utf8')).map(evaluate)))
