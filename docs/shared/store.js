import {drivers,statuses,namespace,profiles,id,initial,verify,DemoError,requireDemo,line,makeOrder,
        transition,finance} from './model.js';
import {source,productName,pantry,groups,sellable} from '../catalog.js';

const names={favorites:'favorites',pulse:'signal',profile:'profile',page:'page'};
const key=k=>namespace+':'+names[k];
const pages=['inicio','menu','favorites','orders'];
const message='Não foi possível salvar. Confira o espaço do navegador e tente novamente.';
const conflict='A demonstração mudou em outra aba. Reabra esta tela para revisar os dados.';
const issues=new Set();
const subscribers=new Set();
let db,channel,state,temporary=false,removed=false,locked=false;
let favorites=[];
function issue(text){
  issues.add(text);
  if(typeof document!=='undefined'){
    const area=document.querySelector('#storage-warning');
    if(area){area.hidden=false;area.textContent=[...issues].join(' ')}
  }
}
function storage(k,value){
  try{
    const store=['profile','page'].includes(k)?sessionStorage:localStorage;
    if(value===undefined)return store.getItem(key(k));
    if(value===null)store.removeItem(key(k));
    else store.setItem(key(k),value);
    return true;
  }catch{
    issue('Algumas preferências podem não ser salvas ou sincronizadas.');
    return false;
  }
}
export function getProfile(){const p=storage('profile');return profiles.includes(p)?p:null}
export function setProfile(p){requireDemo(profiles.includes(p));storage('profile',p)}
export function rememberPage(page){if(pages.includes(page))storage('page',page)}
export function previousPage(){const p=storage('page');return pages.includes(p)?p:'inicio'}
function readFavorites(){
  const raw=storage('favorites');
  if(raw===false)return favorites;
  if(!raw)return [];
  try{
    const a=raw.length<=8000?JSON.parse(raw):null;
    if(Array.isArray(a)&&a.length<=100&&a.every(k=>state.products.some(p=>p.id===k)))return [...new Set(a)];
  }catch{}
  issue('Não foi possível recuperar os favoritos.');
  return [];
}
export function toggleFavorite(product){
  requireDemo(state.products.some(p=>p.id===product));
  const saved=readFavorites();
  favorites=saved.includes(product)?saved.filter(p=>p!==product):[...saved,product];
  if(!storage('favorites',JSON.stringify(favorites)))issue('Favoritos temporários nesta aba.');
  return [...favorites];
}
function clearTab(){
  for(const k of ['profile','page'])storage(k,null);
}
function clearPreferences(){
  clearTab();
  for(const k of ['favorites','pulse'])storage(k,null);
  favorites=[];
}
const kinds=['orders','cart','catalog','settings','reset','remove','favorites'];
function notify(kind,remote=false){
  for(const callback of subscribers)callback(state,[...favorites],kind,remote);
}
function publish(kind){
  const event={type:kind,nonce:id()};
  try{channel?.postMessage(event)}catch{issue('Atualize a outra aba para conferir as mudanças.')}
  if(!channel){
    storage('pulse',JSON.stringify(event));
    storage('pulse',null);
  }
}
function open(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(namespace,1);
    const timeout=setTimeout(()=>reject(new Error()),3500);
    req.onupgradeneeded=()=>req.result.createObjectStore('demo');
    req.onsuccess=()=>{clearTimeout(timeout);if(temporary){req.result.close();return}resolve(req.result)};
    req.onerror=req.onblocked=()=>{clearTimeout(timeout);reject(new Error())};
  });
}
// Leitura, verificação da versão e escrita ocorrem na mesma transação.
function access(mode,change){
  if(!db)return Promise.reject(new Error());
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('demo',mode);
    const table=tx.objectStore('demo');
    const req=table.get('current');
    let result,error;
    req.onsuccess=()=>{
      try{
        result=change(req.result);
        if(result.write)table.put(result.data,'current');
        if(result.remove)table.delete('current');
      }catch(e){error=e;tx.abort()}
    };
    tx.oncomplete=()=>resolve(result.data);
    tx.onabort=()=>reject(error||new Error());
  });
}
function check(data){
  try{return verify(data)}catch{
    locked=true;
    issue('Base local inconsistente. Restaure a demonstração ou remova os dados pelo rodapé.');
    throw new DemoError('Não foi possível validar a base local.');
  }
}
function empty(){
  state=initial();
  removed=true;
  locked=false;
}
let queue=Promise.resolve();
function ordered(fn){
  const next=queue.then(fn);
  queue=next.catch(()=>{});
  return next;
}
function refresh(kind){
  return ordered(async()=>{
    if(!temporary){
      const current=await access('readonly',raw=>({data:raw?check(raw):null}));
      if(!current){
        if(!removed){empty();clearTab();favorites=[];notify('remove',true)}
        return;
      }
      if(state.epoch!==current.epoch){kind='reset';clearTab()}
      else if(current.revision===state.revision)return;
      state=current;locked=false;removed=false;
      favorites=readFavorites();
      notify(kind,true);
    }
  }).catch(()=>issue('Falha na sincronização. Reabra a demonstração.'));
}
function receive(event){
  if(!event||Object.keys(event).length!==2||!kinds.includes(event.type)||typeof event.nonce!=='string'||!/^[a-f0-9]{32}$/.test(event.nonce))return;
  // Mensagens só sinalizam mudanças. Os dados vêm do armazenamento validado.
  refresh(event.type==='remove'||event.type==='reset'?'orders':event.type);
}
function listen(){
  try{
    channel=new BroadcastChannel(namespace);
    channel.onmessage=e=>receive(e.data);
  }catch{channel=null}
  window.addEventListener('storage',e=>{
    if(e.key===key('favorites')){
      favorites=readFavorites();notify('favorites',true);
    }
    if(e.key===key('pulse')&&e.newValue&&e.newValue.length<=128){
      try{receive(JSON.parse(e.newValue))}catch{}
    }
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh('orders')});
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh('orders')});
}
export async function start(callback){
  subscribers.add(callback);
  try{
    db=await open();
    db.onversionchange=()=>{db.close();issue('Reabra a demonstração para atualizar a base.')};
    state=await access('readwrite',raw=>raw===undefined?{data:initial(),write:true}:{data:check(raw)});
  }catch{
    state=initial();
    if(!locked){
      temporary=true;
      db?.close();db=null;
      issue('Modo temporário. Os pedidos ficam somente nesta aba até recarregar.');
    }
  }
  favorites=readFavorites();
  listen();
  notify('init');
}
export function snapshot(){return structuredClone(state)}
export function version(){return state.epoch+':'+state.revision}
function mutate(kind,expected,fn){
  return ordered(async()=>{
    if(locked)throw new DemoError('Restaure a demonstração pelo rodapé para continuar.');
    let value;
    const apply=raw=>{
      requireDemo(raw!==undefined||removed,conflict);
      const next=raw===undefined?structuredClone(state):check(raw);
      requireDemo(expected===next.epoch+':'+next.revision,conflict);
      value=fn(next);
      next.revision++;
      verify(next);
      return {write:true,data:next};
    };
    try{
      state=temporary?apply(structuredClone(state)).data:await access('readwrite',apply);
    }catch(e){
      if(e instanceof DemoError){if(e.message===conflict)refresh('orders');throw e}
      issue(message);
      throw new DemoError(message);
    }
    removed=false;
    notify(kind);
    if(!temporary)publish(kind);
    return value;
  });
}
export function addItem(item,expected=version()){
  return mutate('cart',expected,s=>{
    const l=line(item,s.products,s.extras);
    requireDemo(sellable(s,s.products.find(p=>p.id===l.id)),'Este produto está indisponível.');
    const match=s.cart.find(v=>v.id===l.id&&v.extras.join()===l.extras.join()&&v.notes.join()===l.notes.join());
    if(match&&match.qty+l.qty<=20)match.qty+=l.qty;
    else{requireDemo(s.cart.length<40,'Sua sacola já tem 40 itens diferentes.');s.cart.push(l)}
    s.cartId=id();
  });
}
export function adjustItem(index,delta,expected=version()){
  return mutate('cart',expected,s=>{
    requireDemo(Number.isInteger(index)&&s.cart[index]&&[1,-1].includes(delta));
    const row=s.cart[index];
    requireDemo(row.qty+delta<=20);
    if((row.qty+=delta)===0)s.cart.splice(index,1);
    s.cartId=id();
  });
}
export function checkout(details,expected,cartId){
  return mutate('orders',expected,s=>{
    requireDemo(s.cartId===cartId&&s.cart.length,conflict);
    const order=makeOrder(s,details,s.cart);
    s.cart=[];s.cartId=id();
    return order;
  });
}
export function changeStatus(orderId,status,driver=null,expected=version()){
  return mutate('orders',expected,s=>{
    const order=s.orders.find(o=>o.id===orderId);
    requireDemo(order);
    transition(order,status,Date.now(),driver);
    s.finance=finance(s.orders);
  });
}
export function updateProduct(productId,price,available,expected=version()){
  return mutate('catalog',expected,s=>{
    const p=s.products.find(p=>p.id===productId);
    requireDemo(p&&Number.isSafeInteger(price)&&price>=1&&price<=1000000&&typeof available==='boolean');
    p.price=price;p.available=available;s.cartId=id();
  });
}
export function updateSettings(fee,opens,closes,expected=version()){
  return mutate('settings',expected,s=>{
    requireDemo([fee,opens,closes].every(Number.isSafeInteger)&&fee>=0&&fee<=100000&&opens>=0&&opens<closes&&closes<=24);
    Object.assign(s.settings,{fee,opens,closes});s.cartId=id();
  });
}
export function restore(kind,confirmed){
  requireDemo(confirmed===true&&['reset','remove'].includes(kind));
  return ordered(async()=>{
    const data=initial();
    const remove=kind==='remove';
    try{
      if(!temporary)await access('readwrite',()=>({data,remove,write:!remove}));
    }catch{throw new DemoError('Falha ao alterar a base. Reabra a demonstração e tente novamente.')}
    state=data;removed=remove;locked=false;
    if(!temporary){issues.clear();const area=document.querySelector('#storage-warning');if(area)area.hidden=true}
    clearPreferences();
    notify(kind);
    if(!temporary)publish(kind);
    return !temporary&&issues.size===0;
  });
}

export function assign(orderId,driver,expected=version()){
  return mutate('orders',expected,s=>{
    const o=s.orders.find(x=>x.id===orderId);
    requireDemo(o?.mode==='delivery'&&o.status===statuses[3]&&(driver===null||drivers.includes(driver)));
    o.driver=driver;
  });
}

export function editMenu(kind,d,expected=version()){
  return mutate('catalog',expected,s=>{
    if(kind==='product'){
      const current=s.products.find(p=>p.id===d.key);
      requireDemo(current);
      const base=source(current);
      const p=d.create?{...base,id:base.id+'--'+id()}:current;
      if(d.create){
        requireDemo(s.products.length<100,'Limite de 100 produtos atingido.');
        delete p.code;s.products.push(p);
      }
      requireDemo(d.parts===null||d.parts?.length,'Mantenha pelo menos um ingrediente.');
      const name=productName(base,d.label);
      requireDemo(!s.products.some(x=>x!==p&&x.name===name&&(d.create||p.name!==name)),'Escolha outra variação de nome.');
      Object.assign(p,{price:d.price,available:d.active,category:d.category,name,photo:d.photo,label:d.label,
        choices:d.choices,parts:d.parts});
    }else if(kind==='extra'){
      requireDemo(Object.hasOwn(pantry,d.key));
      s.extras[d.key]={name:pantry[d.key].name,price:d.price,active:d.active};
    }else if(kind==='group'){
      const g=groups.find(g=>g[0]===d.key);
      requireDemo(g&&g[1].includes(d.name));
      s.groups=s.groups.filter(v=>v[0]!==d.key);
      s.groups.splice(d.position,0,[d.key,d.name,g[2],d.active]);
    }else requireDemo(false);
    s.cartId=id();
  });
}

export function offer(promo,expected=version()){
  return mutate('catalog',expected,s=>{
    const i=s.coupons.findIndex(p=>p.code===promo.code);
    requireDemo(promo.end>promo.start,'A data final deve ser igual ou posterior à inicial.');
    if(i<0)s.coupons.push(promo);
    else s.coupons[i]=promo;
    s.cartId=id();
  });
}

export function configure(patch,expected=version()){
  return mutate('settings',expected,s=>{
    if(patch.team)s.settings.team=patch.team;
    else{
      const {fee,opens,closes,eta}=patch;
      requireDemo(opens<closes,'O fechamento deve ser depois da abertura.');
      Object.assign(s.settings,{fee,opens,closes,eta});s.cartId=id();
    }
  });
}
