import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const port=Number(process.env.PORT||3201)
const server=createServer(async(req,res)=>{
  const path=req.url.split('?')[0]
  if(path==='/favicon.ico') {res.writeHead(204);res.end();return}
  const desk=path==='/desk'||path==='/desk.html'
  if((!desk&&!['/','/index.html','/team.html'].includes(path))||!['GET','HEAD'].includes(req.method)) {res.writeHead(404);res.end('Not found');return}
  try {
    const data=await readFile(new URL(path==='/team.html'?'../dist/team.html':desk?'../dist/desk.html':'../dist/index.html',import.meta.url))
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':data.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
    res.end(req.method==='HEAD'?undefined:data)
  } catch {
    res.writeHead(503);res.end('Run npm run build first.')
  }
})
server.listen(port,'127.0.0.1',()=>console.log('Second Sitting: http://127.0.0.1:'+port+'/'))
