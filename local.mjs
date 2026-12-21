import http from 'node:http';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import app from './dist/server/index.js';

const port=Number(process.env.PORT||4328);
const host=process.env.HOST||'127.0.0.1';
fs.mkdirSync('.local',{recursive:true});const db=new DatabaseSync('.local/pedidos.sqlite');
if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='pedidos'").get())db.exec(fs.readFileSync('drizzle/0000_pedidos.sql','utf8'));
const DB={prepare(sql){const stmt=db.prepare(sql);return {bind(...params){return {run:()=>stmt.run(...params),first:()=>stmt.get(...params),all:()=>({results:stmt.all(...params)})}}}}};
http.createServer(async(request,response)=>{
 try{const chunks=[];for await(const c of request)chunks.push(c);
 const headers={...request.headers};delete headers['oai-authenticated-user-id'];
 const req=new Request('http://'+request.headers.host+request.url,{method:request.method,headers,...(chunks.length?{body:Buffer.concat(chunks)}:{})});
 const out=await app.fetch(req,{DB});response.writeHead(out.status,Object.fromEntries(out.headers));response.end(Buffer.from(await out.arrayBuffer()))}
 catch{response.writeHead(500);response.end('Erro no servidor.')}
}).listen(port,host,()=>console.log('Brasa Dourada Hamburgueria em http://'+host+':'+port));

