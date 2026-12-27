// An index for browsing the study. Only the line and type of incident
// enter a shift URL. The desk rebuilds and solves that day independently.
export const resultGroups=[
  ['DS','Several spare combinations'],
  ['r','Reordering alone works'],
  ['u','Printed order works'],
  ['dD','Later pickup possible'],
  ['sS','Extra stock necessary'],
  ['urdsDS','All outcomes']
]
export function matchingLines(series,filter){
  const found=[]
  for(let i=0;i<series.length;i++)if(filter.includes(series[i]))found.push(i+2)
  return found
}
// Index characters are letters or periods. A number after a character
// counts consecutive copies. A single character denotes one copy.
export function writeIndex(s){
  return s.replace(/(.)\1{2,}/g,run=>run[0]+run.length)
}
export function readIndex(s){
  return s.replace(/([a-zA-Z.])(\d+)/g,(_,symbol,n)=>symbol.repeat(Number(n)))
}
// u = unchanged, r = reorder, d = can defer, s = needs stock.
// D and S indicate a second undominated choice of spare stock.
export function incidentIndex(shiftCsv,spareCsv,size){
  const rows=s=>s.trim().split(/\r?\n/).slice(1).map(r=>r.split(','))
  const ok=value=>{if(!value)throw Error('Incomplete or inconsistent incident data.')}
  const index={late5:Array(size).fill('.'),short1:Array(size).fill('.')}
  const keys={unchanged:'u',reordered:'r',canDefer:'d',needsStock:'s'}
  for(const row of rows(shiftCsv)){
    const [line,name]=row,code=keys[row[8]]
    ok(code&&index[name]?.[line-2]==='.')
    index[name][line-2]=code
  }
  const options=new Map()
  for(const [line,name,,rank] of rows(spareCsv)){
    const k=name+'/'+line
    ok(['s','d','S','D'].includes(index[name]?.[line-2]))
    ok(Number(rank)===(options.get(k)||0)+1)
    options.set(k,Number(rank))
    index[name][line-2]=index[name][line-2].toUpperCase()
  }
  ok([...options.values()].every(n=>n>1))
  ok(index.late5.every((value,i)=>(value==='.')===(index.short1[i]==='.')))
  return {late5:index.late5.join(''),short1:index.short1.join('')}
}
