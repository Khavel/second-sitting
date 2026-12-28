import {readFile} from 'node:fs/promises'
import {minify} from 'terser'

export const shared=['model','solver','handoff']
export async function join(names){
  const files=await Promise.all(names.map(n=>readFile(new URL('../src/'+n+'.mjs',import.meta.url),'utf8')))
  return files.map(source=>source.replace(/^export /gm,'').replace(/^import .* from ['"].*['"]\s*$/gm,'')).join('\n')
}

// Both pages are single, portable files. Compact local variable names and
// whitespace, with no unsafe rewrites, property mangling or runtime dependency.
export async function compact(source,top=false){
  const {code}=await minify(source,{ecma:2022,compress:{passes:2},mangle:top?{toplevel:true}:true,
    format:{inline_script:true,comments:'some'}})
  if(!code||/<\/script\b/i.test(code))throw Error('Inline script is incomplete')
  return code
}
export async function deskPage(){
  const source=await join([...shared,'grid','recovery','checkpoint','desk'])
  const code=await compact(source)
  const template=await readFile(new URL('../src/desk.html',import.meta.url),'utf8')
  const page=template.replace('/* DESK */',()=>code)
  if(page.split('__SEED__').length!==2)throw Error('Missing desk placeholder')
  return page
}
