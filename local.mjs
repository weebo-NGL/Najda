// Zero-install local adapter for the same schema, queries, transaction boundaries and Web APIs as D1.
import {DatabaseSync} from 'node:sqlite'
import {createServer} from 'node:http'
import fs from 'node:fs'
import {random} from './core/storage.mjs'
import {api} from './core/api.mjs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const folder=process.env.NAJDA_DIR||'.local'
fs.mkdirSync(folder,{recursive:true})
const keyPath=folder+'/key'
if(!fs.existsSync(keyPath))fs.writeFileSync(keyPath,random(32),{mode:0o600})
const NAJDA_KEY=fs.readFileSync(keyPath,'utf8')
const sql=new DatabaseSync(folder+'/najda.sqlite')
sql.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000')
if(!sql.prepare("SELECT name FROM sqlite_master WHERE name='rooms'").get())
 for(const file of fs.readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort())sql.exec(fs.readFileSync('drizzle/'+file,'utf8'))
const DB={
 prepare(query){
  const s=sql.prepare(query)
  return {bind(...args){return {first:()=>s.get(...args),run:()=>s.run(...args),all:()=>({results:s.all(...args)})}}}
 },
 batch(queries){
  sql.exec('BEGIN IMMEDIATE')
  try{const values=queries.map(q=>q.all());sql.exec('COMMIT');return values}
  catch(e){sql.exec('ROLLBACK');throw e}
 }
}
const types={css:'text/css',js:'text/javascript',html:'text/html',svg:'image/svg+xml',txt:'text/plain',mp4:'video/mp4',webm:'video/webm'}
const port=Number(process.env.PORT||4317)
createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost')
  if(url.pathname==='/api'){
   let body=''
   for await(const c of req){body+=c;if(body.length>20000){res.writeHead(413).end();return}}
   const request=new Request(url,{method:'POST',body,headers:{'content-type':req.headers['content-type']||'', 'cf-connecting-ip':req.socket.remoteAddress}})
   const out=await api(request,{DB,NAJDA_KEY})
   res.writeHead(out.status,Object.fromEntries(out.headers));res.end(await out.text());return
  }
  const file=['/','/prototype','/demo'].includes(url.pathname)?'core/page.html':'public'+url.pathname
  if(file==='public/najda.webm'){
   if(!fs.existsSync(file)){res.writeHead(302,{Location:'https://najda-care-cse251.comfyberyl2.chatgpt.site/najda.webm'}).end();return}
   const size=fs.statSync(file).size
   const part=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
   const start=part?Number(part[1]):0,end=part&&part[2]?Math.min(size-1,Number(part[2])):size-1
   if(start>end){res.writeHead(416).end();return}
   res.setHeader('Accept-Ranges','bytes')
   res.setHeader('Content-Type','video/webm')
   res.setHeader('Content-Length',end-start+1)
   if(part){res.statusCode=206;res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)}
   fs.createReadStream(file,{start,end}).pipe(res);return
  }
  if(!/^(core|public)\/[a-zA-Z0-9_.-]+\.[a-z]+$/.test(file)||!fs.existsSync(file)){res.writeHead(404).end();return}
  res.setHeader('Content-Type',types[file.split('.').pop()]||'application/octet-stream')
  fs.createReadStream(file).pipe(res)
 }catch(e){console.error(e);res.writeHead(500).end()}
}).listen(port,'127.0.0.1',()=>console.log('Najda running on http://127.0.0.1:'+port))

