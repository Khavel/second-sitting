// Extract visible desk text from the released renderer. No network or browser session.
const fs=require('node:fs'),path=require('node:path')
const source=fs.readFileSync(path.join(__dirname,'../../src/team.mjs'),'utf8')
const renderer=source.slice(0,source.indexOf('async function request(payload)'))
const render=new Function('document','location','s',renderer+`
state=s;views=[s.rev,s.rev];draw()
return ['mode','book','desks','receipt'].map(id=>$(id).textContent||$(id).innerHTML)
`)
function summary(s){
 const items={mode:{},book:{},desks:{},receipt:{},controls:{},open:{},copy:{}}
 const fields=render({getElementById:id=>items[id]},{hash:'',href:''},s)
 return fields.map(x=>x.replace(/<details[^>]*>.*?<\/details>|<div class="row">.*?<\/div>|<button.*?<\/button>/g,' ')
 .replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()).join('\n')
}
console.log(JSON.stringify(JSON.parse(fs.readFileSync(0,'utf8')).map(summary)))
