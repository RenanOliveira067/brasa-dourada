import {getProduct,optionsFor,extras,unitPrice,deliveryFee} from './docs/catalog.js';

class Invalid extends Error{}
function limited(value,max,min=0){if(typeof value!=='string'||value.trim().length<min||value.trim().length>max)throw new Invalid('Confira os campos do pedido.');return value.trim()}
function validate(data){
 if(!data||!Array.isArray(data.lines)||!data.lines.length||data.lines.length>40)throw new Invalid('Confira os itens da sacola.');
 if(!['delivery','pickup'].includes(data.mode)||!['Pix','Cartão','Dinheiro'].includes(data.payment))throw new Invalid('Confira a entrega e o pagamento.');
 const customer=limited(data.customer,80,2), phone=limited(data.phone,13,10);
 if(!/^\d{10,13}$/.test(phone))throw new Invalid('Informe um celular válido com DDD.');
 const address=data.mode==='delivery'?limited(data.address,250,8):'';
 const lines=data.lines.map(l=>{
   const p=getProduct(l?.id);if(!p||!Number.isInteger(l.qty)||l.qty<1||l.qty>20||!Array.isArray(l.extras))throw new Invalid('Item ou quantidade inválida.');
   const allowed=optionsFor(p);
   if(l.extras.length>allowed.length||l.extras.some(k=>!allowed.includes(k))||new Set(l.extras).size!==l.extras.length)throw new Invalid('Adicional inválido.');
   return {id:p.id,name:p.name,qty:l.qty,unit:unitPrice(l),options:l.extras.map(k=>extras[k].name),note:limited(l.note??'',200)};
 });
 const fee=data.mode==='delivery'?deliveryFee:0;
 return {customer,phone,address,lines,fee,mode:data.mode,payment:data.payment,status:'Registrado',total:lines.reduce((s,l)=>s+l.qty*l.unit,fee)};
}
const json=(data,status=200,extra={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store',...extra}});
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
function getOwner(req){const user=req.headers.get('oai-authenticated-user-id');if(user)return 'user:'+user;
 const cookie=(req.headers.get('Cookie')||'').match(/(?:^|;\s*)brasa_dourada_visit=([a-f0-9-]+)/i)?.[1];return cookie&&uuid.test(cookie)?'visit:'+cookie:null}
function publicOrder(row){const {customer,phone,address,...rest}=JSON.parse(row.dados);return {...rest,number:row.numero,created:row.criado}}
const pagesOrigin='https://renanoliveira067.github.io';

async function orderApi(req,env,fromPages){
 let owner, data, list;
 if(req.method==='POST'){
   const contentType=req.headers.get('content-type')?.split(';')[0];
   if(contentType!==(fromPages?'text/plain':'application/json'))return json({error:'Formato inválido.'},415);
   const raw=await req.text();
   if(raw.length>45000)return json({error:'Pedido muito grande.'},413);
   try{data=JSON.parse(raw)}catch{return json({error:'Pedido inválido.'},400)}
 }
 if(fromPages){
   // O histórico do Pages usa um identificador aleatório próprio, sem cookies entre sites.
   if(!uuid.test(data?.visitor)||!['list','create'].includes(data?.action)){
     return json({error:'Sessão de pedidos inválida.'},400);
   }
   owner='pages:'+data.visitor;
   list=data.action==='list';
   data=data.order;
 }else{
   const origin=req.headers.get('Origin');
   if(origin&&origin!==new URL(req.url).origin)return json({error:'Origem inválida.'},403);
   owner=getOwner(req);
   list=req.method==='GET';
 }
 if(!owner)return json({error:'Reabra o cardápio para iniciar a sessão de pedidos.'},401);
 if(list){const rows=await env.DB.prepare('SELECT numero, dados, criado FROM pedidos WHERE cliente=? ORDER BY numero DESC LIMIT 100').bind(owner).all();return json(rows.results.map(publicOrder))}
 if(req.method!=='POST')return json({error:'Método indisponível.'},405);
 if(!uuid.test(data?.key))return json({error:'Identificação do pedido inválida.'},400);
 const order=validate(data);
 await env.DB.prepare('INSERT INTO pedidos (cliente,chave,dados,criado) VALUES (?,?,?,?) ON CONFLICT(cliente,chave) DO NOTHING').bind(owner,data.key,JSON.stringify(order),new Date().toISOString()).run();
 const row=await env.DB.prepare('SELECT numero,dados,criado FROM pedidos WHERE cliente=? AND chave=?').bind(owner,data.key).first();
 return json(publicOrder(row),201)
}
async function popularItems(env){
 const query = `SELECT json_extract(item.value, '$.id') AS product,
              SUM(json_extract(item.value, '$.qty')) AS sold
       FROM pedidos AS p, json_each(p.dados, '$.lines') AS item
       WHERE p.criado >= ? AND json_extract(p.dados, '$.status') <> 'Cancelado'
       GROUP BY product ORDER BY sold DESC, product LIMIT 3`;
 const since=new Date(Date.now()-30*86400000).toISOString();
 const rows=await env.DB.prepare(query).bind(since).all();
 const selected=rows.results.map(row=>row.product).filter(getProduct);
 return json(selected.length>=3?selected:[],200,{'Cache-Control':'private, max-age=300'});
}
async function serve(req,env,asset){
 const fromPages=req.headers.get('Origin')===pagesOrigin;
 const response=await handleRequest(req,env,asset,fromPages);
 if(fromPages&&new URL(req.url).pathname.startsWith('/api/')){
   response.headers.set('Access-Control-Allow-Origin',pagesOrigin);
   response.headers.set('Vary','Origin');
 }
 return response;
}
async function handleRequest(req,env,asset,fromPages){
 try{
   const url=new URL(req.url);
   if(url.pathname==='/api/popular'&&req.method==='GET')return await popularItems(env);
   if(url.pathname==='/api/orders')return await orderApi(req,env,fromPages);
   if(!['GET','HEAD'].includes(req.method))return new Response('Método indisponível',{status:405});
   const path=url.pathname==='/'?'/index.html':url.pathname;
   const resource=asset(path);if(!resource)return new Response('Página não encontrada',{status:404});
   const headers={'Content-Type':resource.type,'X-Content-Type-Options':'nosniff','Cache-Control':path.startsWith('/assets/')?'public, max-age=3600':'no-store'};
   if(path==='/index.html'&&!getOwner(req))headers['Set-Cookie']='brasa_dourada_visit='+crypto.randomUUID()+'; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000'+(url.protocol==='https:'?'; Secure':'');
   return new Response(req.method==='HEAD'?null:resource.bytes,{headers});
 }catch(e){return json({error:e instanceof Invalid?e.message:'Não foi possível acessar os pedidos. Tente novamente.'},e instanceof Invalid?400:503)}
}

export {serve};

