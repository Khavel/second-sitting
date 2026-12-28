import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {Buffer} from 'node:buffer'
import {Script} from 'node:vm'
import {benchmark} from './sweep.mjs'
import {shared,join,compact,deskPage} from './bundle.mjs'
import {incidentIndex,matchingLines,writeIndex,readIndex} from '../src/incidents.mjs'
const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8')
const embed=async (path,type)=>'data:'+type+';base64,'+Buffer.from(await readFile(new URL('../assets/'+path,import.meta.url))).toString('base64')
const out=new URL('../dist/',import.meta.url)
await mkdir(out,{recursive:true})
const style=(await read('src/style.css'))
  .replace(/\}\s*\n\s*/g,'}').replace(/\/\*[^]*?\*\//g,'')
  .replaceAll('@man',await embed('manrope.woff2','font/woff2'))
  .replaceAll('@fraunces',await embed('fraunces.woff2','font/woff2'))
  .replaceAll('@italic',await embed('fraunces-i.woff2','font/woff2'))
  .replaceAll('@art',await embed('plates.webp','image/webp'))
const qr=(await read('node_modules/qrcode-generator/dist/qrcode.mjs')).replace(/^export default qrcode;$/m,'').replace(/^export /gm,'')
const desk=await deskPage()
const shell=JSON.stringify(desk).replaceAll('<','\\u003c')
const {counts,examples,csv}=benchmark()
if(csv!==(await read('evidence/grid.csv')).replaceAll('\r\n','\n'))throw Error('Refresh the checked sweep using npm run benchmark -- --csv')
const incidents=incidentIndex(await read('evidence/shift-replay.csv'),await read('evidence/spare-options.csv'),counts.cells)
const cases=(filter,name='short1')=>matchingLines(incidents[name],filter).length
const outcomes={issued:cases('urdsDS'),same:cases('u'),saved:cases('r'),help:cases('dsDS'),
  multipleShort:cases('DS'),multipleLate:cases('DS','late5')}
if(outcomes.issued!==counts.searchYes||outcomes.same+outcomes.saved+outcomes.help!==outcomes.issued)throw Error('Recovery evidence is incomplete')
const reports=(await read('evidence/early-count.csv')).trim().split(/\r?\n/).slice(1).map(s=>s.split(','))
const earlyOnly=reports.filter(r=>r.at(-1)==='earlyOnly').map(r=>Number(r[0]))
if(reports.length!==outcomes.issued||earlyOnly.join()!==matchingLines(incidents.short1,'dD').join())throw Error('Missing early counts.')
outcomes.earlyOnly=earlyOnly.length
const packed={}
for(const [key,series] of Object.entries(incidents)){
  packed[key]=writeIndex(series)
  if(readIndex(packed[key])!==series)throw Error('Simulation index mismatch')
}
const grid=JSON.stringify({counts,examples,outcomes,incidents:packed})
const script='const qrcode=(()=>{\n'+qr+'\nreturn qrcode})()\nconst deskShell='+shell+'\nconst sweep='+grid+'\n'+
  await join([...shared,'art','field','view','margin','paint','batches','forms','share','grid','incidents','recovery','timing','reserve','reserve-view','combined','scan','one','register','bridge','app'])
const notices=await Promise.all(['manrope','fraunces','qr'].map(n=>read('assets/'+n+'-LICENSE.txt')))
const portable=await compact(script,true)
const html=(await read('src/index.html'))
  .replace('/* STYLE */',()=>style)
  .replace('/* APP */',()=>portable)
  .replace('<!-- LICENSES -->',()=>notices.map(s=>'<!--\n'+s.replaceAll('--','- -')+'\n-->').join('\n'))
if(/\/\* (APP|STYLE|DESK) \*\/|@art|@fraunces|@italic|@man/.test(html))throw Error('Build marker remains')
const teamStyle=await read('src/team.css')
const teamCode=await compact(await read('src/team.mjs'),true)
const team=(await read('src/team.html')).replace('/* TEAM STYLE */',()=>teamStyle).replace('/* TEAM APP */',()=>teamCode)
for(const [file,page] of [['team.html',team],['index.html',html],['desk.html',desk.replace('__SEED__','')]]){
  const scripts=[...page.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  if(scripts.length!==1)throw Error('Expected one script in '+file)
  new Script(scripts[0][1],{filename:file})
  if(Buffer.byteLength(page)>(file==='desk.html'?64000:899000))throw Error('Page exceeds size budget')
  await writeFile(new URL(file,out),page)
  console.log('Portable build: dist/'+file+', '+Buffer.byteLength(page)+' bytes')
}
