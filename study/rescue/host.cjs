const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),evaluate=require('../browser/sheet.cjs')
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
const capture='<script>'+read('observe.js')+'</script>'
const local=path.resolve(__dirname,'../../../work/rescue')
fs.mkdirSync(local,{recursive:true})
const html=p=>read('../../dist/'+p+'.html').replace(/<\/body>\s*<\/html>\s*$/,capture+'</body></html>')
const pages={app:html('index'),desk:html('desk'),sheet:read('sheet.html')+capture}
for(const v of Object.values(pages))if(!v.includes(capture))throw Error('Missing recorder')
for(let i=1;i<=7;i++)for(let arm of ['S','P']){
 const port=3510+i+(arm==='S'?10:0),key=arm+i
 const log=v=>fs.appendFileSync(path.join(local,key+'.jsonl'),JSON.stringify(v)+'\n')
 const save=path.join(local,key+'.json')
 http.createServer((req,res)=>{
   const p=req.url.split('?')[0]
   const send=(v,code=200,type='application/json')=>{res.writeHead(code,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','Permissions-Policy':'clipboard-write=()'});res.end(typeof v==='string'?v:JSON.stringify(v))}
   if(req.headers.host!=='127.0.0.1:'+port)return send({},400)
   if(req.method==='GET'){
    if(arm==='P'&&['/','/desk'].includes(p))return send(p==='/'?pages.app:pages.desk,200,'text/html')
    if(arm==='S'&&['/','/receive'].includes(p))return send(pages.sheet.replaceAll('SPARETYPE','babaab'[i-1]==='a'?'plates':'tumblers'),200,'text/html')
    if(arm==='S'&&p==='/frozen'&&fs.existsSync(save))return send(readLocal())
    return send({},404)
   }
   function readLocal(){return fs.readFileSync(save,'utf8')}
   if(req.method!=='POST'||req.headers.origin!=='http://127.0.0.1:'+port)return send({},403)
   let raw='';req.on('data',d=>{if(raw.length<15000)raw+=d})
   req.on('end',()=>{
    try{
     if(raw.length>15000)throw Error('size')
     const e=JSON.parse(raw)
     if(p==='/event'){log(e);return send({ok:true})}
     if(arm==='S'&&(p==='/share'||p==='/calc')){
       const r=evaluate(e.rows,e.order,e.restart)
       if(p==='/share'){
         if(e.restart||r.offer<1||fs.existsSync(save))throw Error('Invalid handover')
         fs.writeFileSync(save,JSON.stringify({...e,offer:r.offer}))
       }
       log({kind:p.slice(1),input:e,result:r});return send(p==='/share'?{ok:true}:r)
     }
     return send({},404)
    }catch(err){send({error:err.message})}
   })
 }).listen(port,'127.0.0.1')
}
console.log('Local synthetic study ready')
