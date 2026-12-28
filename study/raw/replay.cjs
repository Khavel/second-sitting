// Replay every recorded call in memory. Do not write to the operator logs.
const fs=require('node:fs'),path=require('node:path'),x=require('xlsx'),assert=require('node:assert/strict')
const original=require('./run.cjs'),amended=require('./repeat.cjs')
const saved=require('./handover.json')
const file=n=>path.join(__dirname,n)
async function replay(){
 let n=0
 for(const prefix of ['calls','repeat']){
  const adapter=prefix==='calls'?original:amended
  for(const label of (prefix==='calls'?'ABCDEFJKLMNO':'JKLMNO')){
   const calls=fs.readFileSync(file(prefix+'-'+label+'.jsonl'),'utf8').trim().split(/\r?\n/).map(s=>JSON.parse(s))
   for(const c of calls){
    assert.equal(label,c.label)
    const result=await adapter.calcFor(c.label,c.id,c.input,c.seq,saved[label]?.[c.id])
    assert.deepEqual(result,c.result)
    n++
   }
  }
 }
 console.log(n,'calls reproduced, including the first adapter error')
 const workbook=x.utils.book_new()
 for(const label of 'JKL')for(const [id,p] of Object.entries(saved[label])){
  const rows=original.rowsFor(p.raw)
  for(const stage of ['Open','Restart']){
   const restart=stage==='Restart'
   const [time,a,b]=p.recount
   if(restart)rows[1]=['Ready',time,a,b,1,'','']
   const sheet=original.book(rows,restart?p.order:'1234567').wb.Sheets.Register
   if(restart)sheet.C1.v='Test 1 extra'
   x.utils.book_append_sheet(workbook,sheet,stage+' '+id)
  }
 }
 if(process.argv.includes('--export'))x.writeFile(workbook,file('Shifts.xlsx'))
 else {
  const saved=x.readFile(file('Shifts.xlsx'))
  assert.deepEqual(saved.SheetNames,workbook.SheetNames)
  for(const n of workbook.SheetNames)for(const [k,v] of Object.entries(workbook.Sheets[n])){
   if(k.startsWith('!'))continue
   assert.equal(saved.Sheets[n][k].v,v.v)
   assert.equal(saved.Sheets[n][k].f,v.f)
  }
 }
}
replay().catch(e=>{console.error(e);process.exitCode=1})
