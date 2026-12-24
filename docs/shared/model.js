import {defaultGroups,groups,labels,source,productName,ingredients,choices,sellable,pantry,products,extras,getProduct,optionsFor,unitPrice,deliveryFee} from '../catalog.js';

export const namespace='brasa-dourada-demo-v1';
export const profiles=['Proprietário','Atendente','Cozinha','Entregador'];
export const observations=['Sem cebola','Sem tomate','Sem molho','Carne bem passada','Molho separado'];
export const payments=['Pix','Cartão','Dinheiro'];
const numbered=(n,label)=>Array.from({length:n},(_,i)=>label+' '+String(i+1).padStart(2,'0'));
export const customers=numbered(40,'Cliente fictício');
export const addresses=numbered(6,'Vila Imaginária · Quadra fictícia');
export const drivers=numbered(3,'Entregador fictício');
export const staff=['Atendente 01','Atendente 02','Cozinha 01','Cozinha 02',...drivers];
export const shifts=['Abertura','Fechamento','Integral','Folga'];
const roster=()=>staff.map((_,i)=>i%3);
export const coupons=[
  {code:'BRASA10',percent:10},{code:'BOASVINDAS',amount:1000},
  {code:'FRETEGRATIS',shipping:true},{code:'COMBO15',combo:15}
];
export const statuses=['Novo pedido','Aceito','Em preparo','Pronto','Aguardando retirada',
  'Saiu para entrega','Concluído','Recusado','Cancelado'];
export const limit=500;
const minute=60000,day=1440*minute;
const integer=(n,max,min=0)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const list=(a,n)=>Array.isArray(a)&&a.length<=n&&Object.keys(a).length===a.length&&
  Array.from({length:a.length},(_,i)=>i).every(i=>Object.hasOwn(a,i));
function fields(obj,keys){
  const names=keys.split(' ');
  requireDemo(obj&&Object.getPrototypeOf(obj)===Object.prototype&&Object.keys(obj).length===names.length&&
    names.every(name=>Object.hasOwn(obj,name)));
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const unique=(a,allowed)=>list(a,allowed.length)&&new Set(a).size===a.length&&a.every(v=>allowed.includes(v));
const validId=v=>typeof v==='string'&&/^[0-9a-f]{32}$/.test(v);
export function id(){
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
}
export class DemoError extends Error {}
export function requireDemo(ok,message='Dados inválidos. Revise as opções da demonstração.'){
  if(!ok)throw new DemoError(message);
}
export function line(input,catalog=products,prices=null){
  const p=catalog.find(x=>x.id===input?.id);
  requireDemo(p&&integer(input.qty,20,1)&&unique(input.extras,prices?choices(p,prices):catalog===products?optionsFor(p):Object.keys(pantry))&&unique(input.notes,observations));
  return {id:p.id,qty:input.qty,extras:[...input.extras].sort(),notes:[...input.notes].sort()};
}
export function cartLines(items,catalog=products,prices=null){
  requireDemo(list(items,40));
  return items.map(l=>line(l,catalog,prices));
}
export function nextStatuses(status,mode){
  const finalStep=mode==='delivery'?5:4;
  const next=[[1,7,8],[2,8],[3,8],[finalStep,8],[6,8],[6,8],[],[],[]];
  return (next[statuses.indexOf(status)]||[]).map(i=>statuses[i]);
}
export function transition(order,status,at=Date.now(),driver=null){
  requireDemo(nextStatuses(order.status,order.mode).includes(status)&&integer(at,Date.now()+60000,order.history.at(-1).at),
    'Esta mudança de etapa não está disponível. Atualize o pedido.');
  if(status===statuses[5]){
    requireDemo(drivers.includes(driver)&&(!order.driver||order.driver===driver));
    order.driver=driver;
  }
  order.status=status;
  order.history.push({status,at});
}

export const codes=[...coupons.map(c=>c.code),'CHAMA','DOURADA','FESTA','CLUBE','NABRASA','DUPLA','DOMINGO','DELIVERY'];
function validPromo(p){
  if(coupons.some(c=>same(p,c)))return true;
  const kind=['percent','combo','shipping','amount'].find(k=>Object.hasOwn(p,k));
  fields(p,'code active min start end '+kind);
  return codes.includes(p.code)&&typeof p.active==='boolean'&&integer(p.min,1000000)&&
    integer(p.start,4102444800000)&&integer(p.end,4102444800000,p.start+1)&&
    (kind==='shipping'?p[kind]===true:integer(p[kind],kind==='amount'?100000:100,1));
}
export const eligiblePromo=(p,gross,now)=>p.active!==false&&gross>=(p.min||0)&&(!p.end||now>=p.start&&now<p.end);
export function breakdown(lines,fee,code,promo=coupons.find(c=>c.code===code)){
  const gross=lines.reduce((sum,l)=>sum+l.unit*l.qty,0);
  requireDemo(code===null||promo);
  const eligible=lines.reduce((sum,l)=>sum+((l.group||source(l).category)==='combo'?l.unit*l.qty:0),0);
  const discount=promo?.shipping?fee:promo?.amount?Math.min(gross,promo.amount):
    Math.round((promo?.combo?eligible*promo.combo:gross*(promo?.percent||0))/100);
  return {gross,discount,fee,total:gross+fee-discount};
}
export function quote(s,items,delivery,code,now=Date.now()){
  const lines=items.map(l=>({...l,group:s.products.find(p=>p.id===l.id).category,unit:unitPrice(l,s.products,s.extras)}));
  const promo=s.coupons.find(c=>c.code===code);
  const result=breakdown(lines,delivery?s.settings.fee:0,code,promo);
  requireDemo(!code||eligiblePromo(promo,result.gross,now)&&result.discount>0,'Esse cupom não se aplica a este pedido.');
  return result;
}
export function makeOrder(state,details,items,created=Date.now(),seed=false,code=null){
  const {customer,mode,address,payment}=details;
  requireDemo(customers.includes(customer)&&payments.includes(payment)&&['delivery','pickup'].includes(mode));
  requireDemo(mode==='pickup'?address===null:addresses.includes(address));
  requireDemo(state.orders.length<limit,'Limite de pedidos atingido. Restaure a demonstração para recomeçar.');
  const lines=cartLines(items,state.products,state.extras).map(item=>{
    const product=state.products.find(p=>p.id===item.id);
    requireDemo(product&&sellable(state,product),'Há um produto indisponível. Remova-o da sacola.');
    return {...item,name:product.name,price:product.price,parts:product.parts||null,group:product.category,unit:unitPrice(item,state.products,state.extras),
      options:item.extras.map(k=>({name:state.extras[k].name,price:state.extras[k].price}))};
  });
  requireDemo(lines.length);
  const fee=mode==='delivery'?state.settings.fee:0;
  let promotion;
  if(!seed&&details.code){
    code=details.code;
    quote(state,items,mode==='delivery',code,created);
    promotion=structuredClone(state.coupons.find(p=>p.code===code));
  }
  const order={id:id(),number:1001+state.orders.length,seed,customer,address,mode,payment,simulated:true,
    created,lines,code,...(promotion?{promotion}:{}),...breakdown(lines,fee,code,promotion),driver:null,status:statuses[0],history:[{status:statuses[0],at:created}]};
  state.orders.push(order);
  return order;
}
export function finance(orders){
  return orders.filter(o=>o.status===statuses[6]).map(o=>({
    number:o.number,at:o.history.at(-1).at,gross:o.gross,discount:o.discount,fee:o.fee,total:o.total,payment:o.payment
  }));
}
export function indicators(state,now=Date.now()){
  const sales=state.finance.filter(x=>x.at>=now-30*day);
  const counts=new Map();
  for(const o of state.orders){
    if(o.created<now-30*day||[statuses[7],statuses[8]].includes(o.status))continue;
    for(const l of o.lines)counts.set(l.id,(counts.get(l.id)||0)+l.qty);
  }
  return {revenue:sales.reduce((n,s)=>n+s.total,0),completed:sales.length,
    ranking:[...counts].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([key])=>key)};
}
export function initial(now=Date.now()){
  const state={version:1,epoch:id(),revision:0,created:now,cart:[],cartId:id(),orders:[],
    products:products.map(p=>({...p,available:true})),groups:defaultGroups(),extras:structuredClone(extras),customers,addresses,drivers,coupons:structuredClone(coupons),
    settings:{fee:deliveryFee,opens:18,closes:23,eta:30,team:roster()},finance:[]};
  for(let i=0;i<158;i++){
    const active=i>=150;
    const stage=active?[0,0,1,2,2,3,4,5][i-150]:i%23===0?7:i%17===0?8:6;
    const mode=stage===4?'pickup':stage===5||i%3?'delivery':'pickup';
    const when=active?now-(2+(i-150)*4)*minute:now-(29-Math.floor(i/5))*day-(5-i%5)*96*minute;
    const main=products[i%9===0?1:i%7===0?11:(i*13)%products.length];
    const option=optionsFor(main)[0];
    const items=[{id:main.id,qty:i%6===0?2:1,extras:option&&i%4===0?[option]:[],
      notes:main.category==='burger'&&i%2===0?[observations[i%5]]:[]}];
    if(i%3===0)items.push({id:'cola',qty:1,extras:[],notes:[]});
    const code=active?null:i%11===0?'BRASA10':i%13===0?'BOASVINDAS':
      i%5===0&&mode==='delivery'?'FRETEGRATIS':main.category==='combo'?'COMBO15':null;
    const order=makeOrder(state,{customer:customers[i%40],payment:payments[(i+Math.floor(i/4))%3],
      mode,address:mode==='delivery'?addresses[i%6]:null},items,when,true,code);
    const path=stage===7?[7]:stage===8?[1,8]:[1,2,3,mode==='delivery'?5:4,6].slice(0,Math.min(5,stage===5?4:stage));
    path.forEach((index,j)=>transition(order,statuses[index],when+[1,4,15,19,35][j]*minute,drivers[i%3]));
  }
  state.finance=finance(state.orders);
  return state;
}

// As descrições, opções e códigos que podem chegar à loja são de listas locais conhecidas.
function verifyOrder(o,i,catalog){
  fields(o,'id number seed customer address mode payment simulated created lines code gross discount fee total driver status history'+(Object.hasOwn(o,'promotion')?' promotion':''));
  requireDemo(validId(o.id)&&o.number===1001+i&&o.seed===(i<158)&&o.simulated===true&&
    integer(o.created,Date.now()+60000,1)&&customers.includes(o.customer)&&payments.includes(o.payment)&&
    (o.mode==='delivery'?addresses.includes(o.address):o.mode==='pickup'&&o.address===null)&&
    integer(o.fee,100000)&&(o.mode==='delivery'||!o.fee)&&list(o.lines,40)&&o.lines.length>0);
  for(const l of o.lines){
    fields(l,'id qty extras notes name price unit options'+(Object.hasOwn(l,'group')?' parts group':''));
    if(Object.hasOwn(l,'group'))requireDemo(groups.some(g=>g[0]===l.group)&&(l.parts===null||validParts(l.parts,source(l))));
    const item=line(l,catalog);
    requireDemo(integer(l.price,1000000,1)&&labels.some((_,n)=>l.name===productName(source(item),n))&&list(l.options,24)&&
      l.options.length===item.extras.length&&l.options.every((opt,k)=>same(opt,{name:pantry[item.extras[k]].name,price:opt.price})&&integer(opt.price,100000))&&
      l.unit===l.price+l.options.reduce((sum,opt)=>sum+opt.price,0));
  }
  if(Object.hasOwn(o,'promotion'))requireDemo(validPromo(o.promotion)&&o.code===o.promotion.code&&eligiblePromo(o.promotion,o.gross,o.created)&&o.discount>0);
  const totals=breakdown(o.lines,o.fee,o.code,o.promotion);
  requireDemo(Object.keys(totals).every(k=>o[k]===totals[k]));
  requireDemo(list(o.history,6)&&o.history.length&&o.history[0].status===statuses[0]&&o.history[0].at===o.created);
  for(const step of o.history){
    fields(step,'status at');
    requireDemo(integer(step.at,Date.now()+60000,o.created));
  }
  const replay={mode:o.mode,status:statuses[0],history:[o.history[0]],driver:null};
  for(const step of o.history.slice(1))transition(replay,step.status,step.at,o.driver);
  const assigned=drivers.includes(o.driver)&&o.mode==='delivery'&&o.history.some(h=>h.status===statuses[3]);
  requireDemo(replay.status===o.status&&(replay.driver===o.driver||assigned));
}
export function verify(state){
  if(!Object.hasOwn(state,'groups'))state.groups=defaultGroups();
  fields(state,'groups version epoch revision created cart cartId orders products extras customers addresses drivers coupons settings finance');
  if(!Object.hasOwn(state.settings,'eta')&&!Object.hasOwn(state.settings,'team')){
    state.settings.eta=30;state.settings.team=roster();
  }
  fields(state.settings,'fee opens closes eta team');
  requireDemo(state?.version===1&&validId(state.epoch)&&validId(state.cartId)&&integer(state.revision,1e9)&&
    integer(state.created,Date.now()+60000,1)&&list(state.products,100)&&state.products.length>=products.length&&
    list(state.orders,limit)&&state.orders.length>=158&&list(state.finance,limit));
  checkMenu(state);
  requireDemo(list(state.coupons,codes.length)&&state.coupons.length>=4&&state.coupons.every(validPromo)&&
    new Set(state.coupons.map(p=>p.code)).size===state.coupons.length&&coupons.every(c=>state.coupons.some(p=>p.code===c.code)));
  for(const [key,original] of Object.entries({customers,addresses,drivers}))requireDemo(same(state[key],original));
  const s=state.settings;
  requireDemo(integer(s.eta,120,10)&&list(s.team,staff.length)&&s.team.length===staff.length&&s.team.every(n=>integer(n,shifts.length-1)));
  requireDemo(integer(s.fee,100000)&&integer(s.opens,23)&&integer(s.closes,24,s.opens+1));
  requireDemo(same(cartLines(state.cart,state.products),state.cart));
  state.orders.forEach((o,i)=>verifyOrder(o,i,state.products));
  requireDemo(new Set(state.orders.map(o=>o.id)).size===state.orders.length&&same(state.finance,finance(state.orders)));
  return state;
}

function validParts(parts,base){
  return unique(parts,ingredients(base))&&parts.length>0;
}
function checkMenu(s){
  requireDemo(list(s.groups,groups.length)&&s.groups.length>=6);
  const ids=s.groups.map(g=>g[0]);
  requireDemo(new Set(ids).size===ids.length);
  for(const [i,g] of s.groups.entries()){
    const def=groups.find(v=>v[0]===g[0]);
    requireDemo(def&&list(g,4)&&g.length===4&&def[1].includes(g[1])&&g[2]===def[2]&&typeof g[3]==='boolean');
  }
  requireDemo(defaultGroups().every(g=>ids.includes(g[0])));
  requireDemo(Object.keys(extras).every(k=>Object.hasOwn(s.extras,k))&&Object.getPrototypeOf(s.extras)===Object.prototype);
  for(const [k,e] of Object.entries(s.extras)){
    requireDemo(Object.hasOwn(pantry,k)&&e.name===pantry[k].name&&integer(e.price,100000)&&
      (same(e,{name:e.name,price:e.price})||typeof e.active==='boolean'&&same(e,{name:e.name,price:e.price,active:e.active})));
  }
  requireDemo(new Set(s.products.map(p=>p.id)).size===s.products.length);
  for(const [i,p] of s.products.entries()){
    const base=source(p);
    requireDemo(base&&integer(p.price,1000000,1)&&typeof p.available==='boolean'&&ids.includes(p.category));
    requireDemo(i<products.length?p.id===products[i].id:typeof p.id==='string'&&/^\w[\w-]*--[0-9a-f]{32}$/.test(p.id)&&p.id===base.id+'--'+p.id.slice(-32));
    const expected={...base,price:p.price,available:p.available};
    if(Object.hasOwn(p,'photo')){
      requireDemo(getProduct(p.photo)&&integer(p.label,labels.length-1)&&unique(p.choices,Object.keys(s.extras))&&
        (p.parts===null||validParts(p.parts,base)));
      Object.assign(expected,{id:p.id,photo:p.photo,label:p.label,name:productName(base,p.label),
        choices:p.choices,parts:p.parts,category:p.category});
      if(i>=products.length)delete expected.code;
    }else requireDemo(i<products.length);
    requireDemo(same(p,expected));
  }
}
