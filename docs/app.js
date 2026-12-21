import {animateBurger} from './hero.js';
import {categories,products,extras,deliveryFee,money,getProduct,optionsFor,unitPrice,subtotal} from './catalog.js';
import {icon,mark} from './icons.js';

const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('brasa-dourada-'+key))??fallback}catch{return fallback}};
const save=(key,value)=>localStorage.setItem('brasa-dourada-'+key,JSON.stringify(value));
let cart=read('cart',[]), favorites=read('favorites',[]), category='all', query='', current='', draft=null, busy=false, generation=0;
const dialog=$('#dialog'), sheet=$('#sheet');
const button=(action,label,cls='secondary')=>`<button class="${cls}" data-action="${action}">${label}</button>`;
const closeButton='<button class="close" data-action="close" aria-label="Fechar">'+icon('x')+'</button>';
const headline=title=>`<div class="sheet-head"><h2 id="sheet-title" class="sheet-title">${title}</h2>${closeButton}</div>`;
const empty=(ic,title,desc,action,label)=>`<div class="empty">${icon(ic,36)}<h3>${title}</h3><p>${desc}</p>${button(action,label)}</div>`;
let toastTimer;
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2300)}
function openSheet(html){sheet.innerHTML=html;dialog.setAttribute('aria-labelledby','sheet-title');if(!dialog.open)dialog.showModal();dialog.scrollTop=0}
function go(page){if(dialog.open)dialog.close();if(location.hash==='#'+page)render();else location.hash=page}
const tabs=[['inicio','Início','home'],['menu','Cardápio','burger'],['favorites','Favoritos','heart'],['orders','Meus pedidos','receipt']];
const moneyLabel=n=>n===1?'1 item':n+' itens';
const onHome=()=>current==='inicio'||current==='menu';
const motionOK=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
let groupSize=0;
let bestSellers=[];
const menuHeader=()=>current==='favorites'?'Meus favoritos':'Nosso cardápio';
function syncNav(){
  const count=cart.reduce((sum,l)=>sum+l.qty,0);
  const nav=([id,label,ic])=>`<a href="#${id}" class="nav-btn ${current===id?'active':''}" ${current===id?'aria-current="page"':''}>${icon(ic,21)}${label}</a>`;
  for(const id of ['desktop-nav','mobile-nav'])$('#'+id).innerHTML=tabs.map(nav).join('');
  $('#top-bag').innerHTML=`${icon('bag',20)}<span>Minha sacola</span><b class="counter">${count}</b>`;
  const mini=$('#mini-bag');
  mini.hidden=!count;
  mini.innerHTML=`<span>${icon('bag',19)} ${moneyLabel(count)}</span><strong>Ver sacola</strong><span>${money(subtotal(cart))}</span>`;
  document.body.classList.toggle('has-cart',Boolean(count));
}
function service(){
  const hour=Number(new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Cuiaba',hour:'2-digit',hourCycle:'h23'}).format(new Date()));
  const open=hour>=18&&hour<23;
  $('#open-state').textContent=open?'Aberto agora':hour<18?'Abre às 18h':'Fechado agora';
  $('.service').classList.toggle('open',open);
}
function serviceSheet(){
  openSheet(headline('Funcionamento')+`<div class="sheet-body service-info">
    <p class="muted">Horários e prazos de demonstração para o portfólio.</p>
    <div>${icon('clock')}<span>Todos os dias<b>Das 18h às 23h · Cuiabá</b></span></div>
    <div>${icon('truck')}<span>Entrega em 30–45 min<b>Taxa de ${money(deliveryFee)}</b></span></div>
    <div>${icon('shop')}<span>Retirada no balcão<b>Grátis</b></span></div>
    <div>${icon('bag')}<span>Pedido mínimo<b>Sem valor mínimo</b></span></div>
    </div>`);
}
function quickOrder(){
  if(cart.length){showCart();return}
  go('menu');
}
function card(p,index){
  const fav=favorites.includes(p.id);
  const popular=bestSellers.includes(p.id);
  const code=p.code?`<span class="menu-code">${p.code}</span>`:'';
  const ribbon=popular?`<span class="selling">${icon('flame',15)}Mais pedido</span>`:'';
  const gift=p.contents?`<span class="surprise">${icon('combo',16)}${p.servings===1?'Individual':p.servings+' lanches'}</span>`:'';
  const text=p.contents?p.contents.join(' · '):p.description;
  return `<article class="card ${p.contents?'offer-card':'menu-card'}" style="--delay:${index%3*28}ms">
    <button class="pic" data-action="product" data-id="${p.id}" aria-label="Ver ${p.name}">
      <img src="./assets/${p.id}.webp" width="506" height="335" alt="${p.name}" loading="lazy" decoding="async">
    </button>
    <button class="heart" data-action="favorite" data-id="${p.id}" aria-label="${fav?'Remover dos':'Adicionar aos'} favoritos: ${p.name}" aria-pressed="${fav}">${icon('heart',18)}</button>
    <div class="card-copy">
      ${gift}${ribbon}
      <h3><button class="card-name" data-action="product" data-id="${p.id}">${code}${p.name}</button></h3>
      <p>${text}</p>
      <div class="card-foot"><span class="price">${money(p.price)}</span>
        <button class="plus" data-action="product" data-id="${p.id}" aria-label="Adicionar ${p.name}">${icon('plus',19)}<span>Adicionar</span></button>
      </div>
    </div>
  </article>`;
}
const reveal=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(!entry.isIntersecting)continue;
    entry.target.classList.add('revealed');
    reveal.unobserve(entry.target);
  }
},{rootMargin:'50px 0px'});

const sections = [
  ['promo','Combos com surpresinha','gift'],
  ['burger','Lanches','burger'],
  ['dog','Dogs prensados','dog'],
  ['side','Porções','fries'],
  ['mix','Combos de porções','platter'],
  ['original','Especiais da Brasa Dourada','flame'],
  ['drink','Bebidas','cup']
];
function sectionFor(p){
  if(p.contents)return 'promo';
  if(!p.code&&p.category!=='drink')return 'original';
  return p.category;
}
function matchesMenu(p){
  if(current==='favorites'&&!favorites.includes(p.id))return false;
  if(category!=='all'&&category!==p.category)return false;
  if(category==='combo'&&groupSize&&p.servings!==groupSize)return false;
  const words=fold(query.trim()).replace(/[-–]/g,' ').split(/\s+/);
  if(words.length===1&&/^#?\d{1,2}[ab]?$/.test(words[0])){
    const number=words[0].replace(/^#/,'').padStart(2,'0').toUpperCase();
    return p.code===number || (number==='28'&&p.code?.startsWith('28'));
  }
  const keywords={dog:'hot dog cachorro quente',burger:'hamburgueres lanches',mix:'porções combos',combo:'combos promocionais'};
  const haystack=fold([p.name,p.description,p.tag,keywords[p.category],categories.find(c=>c[0]===p.category)?.[1]].join(' ')).replace(/[-–]/g,' ');
  if(words[0]==='x' && words.length>1){
    return haystack.includes('x '+words[1]) && words.slice(2).every(word=>haystack.includes(word));
  }
  return words.every(word=>haystack.includes(word));
}
function renderSection([id,title,ic],rows){
  if(!rows.length)return '';
  const carousel=id==='promo'&&category==='all'&&!query.trim()&&current!=='favorites'&&rows.length>3;
  const controls=carousel?`<div class="rail-controls">
    <button data-action="rail-back" aria-label="Combos anteriores">${icon('back',18)}</button>
    <button data-action="rail-next" aria-label="Próximos combos">${icon('back',18)}</button>
  </div>`:'';
  return `<section class="menu-block ${id==='promo'?'promotions':''}">
    <div class="group-head"><h3 class="group-title">${icon(ic,22)}${title}</h3>${controls}</div>
    <div class="grid ${carousel?'offer-rail':''}">${rows.map(card).join('')}</div>
  </section>`;
}
function syncRail(){
  const rail=$('.offer-rail');
  if(!rail)return;
  $('[data-action="rail-back"]').disabled=rail.scrollLeft<2;
  $('[data-action="rail-next"]').disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2;
}
function drawGrid(){
  const result=products.filter(matchesMenu);
  const items=$('#items');
  reveal.disconnect();
  if(!result.length){
    items.innerHTML=current==='favorites'&&!favorites.length
      ?empty('heart','Seus favoritos ficam aqui','Toque no coração de um item para salvá-lo.','home','Explorar cardápio')
      :empty('search','Nenhum item encontrado','Experimente outro nome, número ou categoria.','reset','Limpar filtros');
  }else{
    const groups=sections.map(s=>renderSection(s,result.filter(p=>sectionFor(p)===s[0])));
    if(current==='inicio' && category==='all' && !query.trim() && bestSellers.length){
      groups.splice(1,0,renderSection(['ranking','Mais pedidos','flame'],bestSellers.map(getProduct)));
    }
    items.innerHTML=groups.join('');
    const rail=$('.offer-rail');
    if(rail){
      rail.addEventListener('scroll',syncRail,{passive:true});
      syncRail();
    }
    if(motionOK())items.querySelectorAll('.card').forEach(c=>reveal.observe(c));
  }
  for(const b of document.querySelectorAll('[data-action="category"]')){
    const active=b.dataset.id===category;
    b.classList.toggle('active',active);
    b.setAttribute('aria-pressed',String(active));
  }
  const portions=$('#size-filter');
  portions.hidden=category!=='combo';
  for(const b of portions.querySelectorAll('button')){
    b.setAttribute('aria-pressed',String(Number(b.dataset.id)===groupSize));
  }
  $('#result-count').textContent=query.trim()?moneyLabel(result.length):'';
}
function drawMenu(){
  $('#menu-section').innerHTML=`<div class="section-head">
    <h2>${menuHeader()}<span class="heading-mark">.</span></h2>
    <label class="search">${icon('search',19)}<input type="search" id="search" aria-label="Buscar no cardápio" placeholder="Nome, ingrediente ou número" value="${esc(query)}"></label>
    </div>
    <div class="filters" aria-label="Categorias">${categories.map(([id,name,ic])=>`<button class="chip" data-action="category" data-id="${id}">${icon(ic,19)}${name}</button>`).join('')}</div>
    <div id="size-filter" aria-label="Quantidade de lanches" hidden>${['Todos','1 lanche','2 lanches','3 lanches','4 lanches'].map((label,n)=>`<button data-action="size" data-id="${n}">${label}</button>`).join('')}</div>
    <div role="status" id="result-count"></div>
    <div id="items"></div>`;
  drawGrid();
}

function scrollToMenu(){
  $('#menu-section').scrollIntoView({behavior:motionOK()?'smooth':'instant',block:'start'});
}
function render(){
  const next=location.hash.slice(1);
  const page=tabs.some(t=>t[0]===next)?next:'inicio';
  const oldPage=current;
  if(page!==oldPage){category='all';groupSize=0;query=''}
  current=page;
  $('#hero').hidden=page!=='inicio';
  $('#menu-section').setAttribute('aria-label',page==='orders'?'Meus pedidos':menuHeader());
  syncNav();
  if(page==='orders')renderOrders();
  else drawMenu();
  window.scrollTo({top:0,behavior:'instant'});
  if(oldPage&&motionOK())$('#menu-section').animate([{opacity:.45,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:230});
}
function favorite(btn,id){
  const active=!favorites.includes(id);
  favorites=active?[...favorites,id]:favorites.filter(k=>k!==id);
  save('favorites',favorites);
  if(current==='favorites'){drawGrid();return}
  for(const heart of document.querySelectorAll('.heart[data-id="'+id+'"]')){
    heart.setAttribute('aria-pressed',String(active));
    heart.setAttribute('aria-label',(active?'Remover dos':'Adicionar aos')+' favoritos: '+getProduct(id).name);
  }
  if(motionOK())btn.querySelector('svg').animate([{transform:'scale(.78)'},{transform:'scale(1.32)'},{transform:'scale(1)'}],{duration:320});
}

const onPages=location.origin==='https://renanoliveira067.github.io';
const backend=onPages?'https://brasa-dourada.leapingtiger64.chatgpt.site':'';
function pagesOrderRequest(order){
  let visitor=read('visitor',null);
  if(!visitor){
    visitor=crypto.randomUUID();
    save('visitor',visitor);
  }
  return {
    method:'POST',
    credentials:'omit',
    headers:{'Content-Type':'text/plain;charset=UTF-8'},
    body:JSON.stringify({visitor,action:order?'create':'list',order})
  };
}
async function api(path,options={}){
  let init=options;
  if(onPages&&path==='orders'){
    init=pagesOrderRequest(options.body?JSON.parse(options.body):undefined);
  }else if(options.body){
    init={...options,headers:{'Content-Type':'application/json'}};
  }
  let response,data;
  try{
    response=await fetch(backend+'/api/'+path,init);
    data=await response.json();
  }catch{
    throw Error('O serviço está indisponível. Tente novamente.');
  }
  if(!response.ok)throw Error(data.error||'Falha ao registrar o pedido. Tente novamente.');
  return data;
}
function receipt(o){
 return `<article class="receipt"><details><summary><span><strong>Pedido nº ${esc(o.number)}</strong><small>${new Date(o.created).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})} · ${o.mode==='delivery'?'Entrega':'Retirada'}</small></span><span><b>${money(o.total)}</b><small class="status">${esc(o.status)}</small></span></summary><div><ul>${o.lines.map(l=>`<li>${l.qty} × ${esc(l.name)} · ${money(l.unit*l.qty)}${l.options?.length?`<small>${esc(l.options.join(', '))}</small>`:''}${l.note?`<small>${esc(l.note)}</small>`:''}</li>`).join('')}</ul><div class="summary-row"><span>${o.mode==='delivery'?'Taxa de entrega':'Retirada'}</span><span>${money(o.fee)}</span></div><div class="summary-row"><span>Pagamento no recebimento</span><b>${esc(o.payment)}</b></div></div></details></article>`;
}
async function renderOrders(){
 const token=++generation;
 $('#menu-section').innerHTML='<div class="section-head"><h2>Meus pedidos<span class="heading-mark">.</span></h2></div><div class="orders-grid" aria-live="polite">Carregando pedidos…</div>';
 try{const orders=await api('orders');if(current!=='orders'||token!==generation)return;$('.orders-grid').innerHTML=orders.length?orders.map(receipt).join(''):empty('receipt','Seu primeiro pedido começa aqui','Escolha um item no cardápio para montar sua sacola.','home','Ver cardápio')}catch(e){if(current==='orders'&&token===generation)$('.orders-grid').innerHTML=empty('receipt','Não foi possível carregar',esc(e.message),'orders','Tentar novamente')}
}
function stepper(qty,kind,idx=''){return `<div class="stepper"><button data-action="${kind}-minus" data-id="${idx}" aria-label="${kind==='cart'&&qty===1?'Remover item':'Diminuir quantidade'}" ${kind==='draft'&&qty===1?'disabled':''}>${icon(kind==='cart'&&qty===1?'bin':'minus',16)}</button><b>${qty}</b><button data-action="${kind}-plus" data-id="${idx}" aria-label="Aumentar quantidade" ${qty>=20?'disabled':''}>${icon('plus',16)}</button></div>`}
function draftFoot(){return `${stepper(draft.qty,'draft')}<button class="primary" data-action="add">Adicionar · ${money(unitPrice(draft)*draft.qty)}</button>`}
function productSheet(id){
  const p=getProduct(id);
  draft={id,qty:1,extras:[],note:''};
  const opts=optionsFor(p);
  const contents=p.contents?`<ul class="contents">${p.contents.map(s=>`<li>${icon('check',17)}${s}</li>`).join('')}<li>${icon('gift',17)}Surpresinha inclusa</li></ul>`:`<p class="description">${p.description}</p>`;
  const options=opts.map(k=>`<label class="opt"><input type="checkbox" name="extra" value="${k}">${extras[k].name}<small>+ ${money(extras[k].price)}</small></label>`).join('');
  const additional=opts.length?`<details class="extra-list" ${opts.length<=4?'open':''}>
      <summary>Adicionais <small id="extra-count">Opcionais</small></summary>
      ${p.contents?'<p>Os adicionais são cobrados uma vez por combo. Indique o lanche nas observações.</p>':''}
      ${options}
    </details>`:'';
  openSheet(`<div class="detail-pic"><img src="./assets/${id}.webp" alt="${p.name}">${closeButton}</div>
    <div class="detail-body">
      <div class="detail-title"><h2 id="sheet-title">${p.code?`<span class="menu-code">${p.code}</span>`:''}${p.name}</h2><span class="price">${money(p.price)}</span></div>
      ${contents}${additional}
      <label class="field-label" for="item-note">Observações <span class="optional">(opcional)</span></label>
      <textarea id="item-note" maxlength="200" placeholder="Alguma preferência para este item?"></textarea>
    </div><div class="sheet-foot">${draftFoot()}</div>`);
}

function editedCart(){save('cart',cart);save('pending',null);syncNav()}
function addItem(){
 draft.note=$('#item-note').value.trim();draft.extras.sort();
 const match=cart.find(l=>l.id===draft.id&&l.note===draft.note&&l.extras.join()===draft.extras.join());
 if(match&&match.qty+draft.qty<=20)match.qty+=draft.qty;else if(cart.length<40)cart.push({...draft});else{toast('Sua sacola já tem 40 itens diferentes.');return}
 editedCart();dialog.close();toast('Item adicionado à sacola');
 if(motionOK())$('#top-bag').animate([{transform:'scale(1)'},{transform:'scale(1.07)'},{transform:'scale(1)'}],{duration:340});
}
function showCart(){
 openSheet(headline('Sua sacola')+(cart.length?`<div class="sheet-body">${cart.map((l,i)=>`<div class="cart-row"><img src="./assets/${l.id}.webp" alt=""><div><h3>${getProduct(l.id).name}</h3><small>${esc(l.extras.map(k=>extras[k].name).join(', '))}</small><small>${esc(l.note)}</small>${stepper(l.qty,'cart',i)}</div><b>${money(unitPrice(l)*l.qty)}</b></div>`).join('')}<div class="summary-row total"><span>Subtotal</span><span>${money(subtotal(cart))}</span></div></div><div class="sheet-foot">${button('checkout','Continuar pedido','primary')}</div>`:empty('bag','Sua sacola está vazia','Escolha um hambúrguer ou um acompanhamento.','home','Ver cardápio')));
}
function checkout(){
 const cached=read('pending',null)?.request;
 openSheet(headline('Finalizar pedido')+`<form class="order-form" id="checkout"><fieldset><legend>Como deseja receber?</legend><div class="seg"><label><input type="radio" name="mode" value="pickup" checked>${icon('shop',18)}Retirada</label><label><input type="radio" name="mode" value="delivery">${icon('truck',18)}Entrega</label></div></fieldset><label class="field-label" for="customer">Seu nome</label><input class="form-field" id="customer" name="customer" autocomplete="name" maxlength="80" minlength="2" required><label class="field-label" for="phone">Celular com DDD</label><input class="form-field" id="phone" name="phone" type="tel" autocomplete="tel" maxlength="20" inputmode="tel" placeholder="(65) 99999-9999" required><div id="address-block" hidden><label class="field-label" for="address">Endereço de entrega</label><textarea name="address" id="address" autocomplete="street-address" minlength="8" maxlength="250" placeholder="Rua, número, bairro, cidade e complemento"></textarea></div><label class="field-label" for="payment">Pagamento no recebimento</label><select class="form-field" id="payment" name="payment"><option>Pix</option><option>Cartão</option><option>Dinheiro</option></select><div id="totals" style="margin-top:14px"></div><p class="error" id="form-error" role="alert"></p><button type="submit" class="primary">Confirmar pedido</button><button type="button" data-action="cart" class="link-btn" style="margin-top:12px">Voltar à sacola</button></form>`);
 const form=$('#checkout');if(cached){for(const key of ['mode','customer','phone','address','payment'])form.elements[key].value=cached[key]}
 updateTotals();
}
function updateTotals(){const delivery=$('#checkout').elements.mode.value==='delivery';$('#address-block').hidden=!delivery;$('#address').required=delivery;const sub=subtotal(cart),fee=delivery?deliveryFee:0;$('#totals').innerHTML=`<div class="summary-row"><span>Subtotal</span><b>${money(sub)}</b></div><div class="summary-row"><span>${delivery?'Taxa de entrega':'Retirada'}</span><b>${fee?money(fee):'Grátis'}</b></div><div class="summary-row total"><span>Total</span><span>${money(sub+fee)}</span></div>`}
async function confirmOrder(form){
 if(busy)return;
 const details=Object.fromEntries(new FormData(form));details.customer=details.customer.trim();details.phone=details.phone.replace(/\D/g,'');details.address=details.mode==='delivery'?details.address.trim():'';
 if(details.phone.length<10||details.phone.length>13){$('#form-error').textContent='Confira o celular e inclua o DDD.';return}
 const request={...details,lines:cart};const prev=read('pending',null);const key=JSON.stringify(prev?.request)===JSON.stringify(request)?prev.key:crypto.randomUUID();
 save('pending',{key,request});busy=true;const submit=form.querySelector('[type=submit]');submit.disabled=true;submit.textContent='Registrando…';$('#form-error').textContent='';
 try{const o=await api('orders',{method:'POST',body:JSON.stringify({...request,key})});cart=[];editedCart();openSheet(headline('Pedido registrado')+`<div class="empty"><span class="success-icon">${icon('check',34)}</span><h3>Pedido nº ${esc(o.number)}</h3><p>${o.mode==='delivery'?'Entrega':'Retirada na loja'} · ${money(o.total)}<br>Pagamento no recebimento por ${esc(o.payment)}.</p>${button('orders','Ver meus pedidos','primary')}</div>`)}
 catch(e){$('#form-error').textContent=e.message;submit.disabled=false;submit.textContent='Tentar novamente'}finally{busy=false}
}
document.addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value;drawGrid()}});
document.addEventListener('change',e=>{if(e.target.name==='extra'){draft.extras=[...sheet.querySelectorAll('[name=extra]:checked')].map(el=>el.value);
 const chosen=draft.extras.length;
 $('#extra-count').textContent=chosen?(chosen===1?'1 selecionado':chosen+' selecionados'):'Opcionais';
 $('.sheet-foot').innerHTML=draftFoot()}if(e.target.name==='mode')updateTotals()});
document.addEventListener('submit',e=>{if(e.target.id==='checkout'){e.preventDefault();confirmOrder(e.target)}});
dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
dialog.addEventListener('click',e=>{if(e.target===dialog&&!busy){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-action]');if(!btn||busy)return;const {action,id}=btn.dataset;
 switch(action){
 case 'order':quickOrder();break;case 'service':serviceSheet();break;case 'home':go('menu');break;case 'orders':go('orders');break;
 case 'close':dialog.close();break;case 'reset':category='all';groupSize=0;query='';drawMenu();break;
 case 'rail-back':case 'rail-next':{
   const rail=$('.offer-rail');
   const distance=rail.children[1].offsetLeft-rail.children[0].offsetLeft;
   rail.scrollBy({left:distance*(action==='rail-next'?1:-1),behavior:motionOK()?'smooth':'instant'});
   break;
 }
 case 'size':groupSize=Number(id);drawGrid();break;
 case 'category':
   category=id;groupSize=0;drawGrid();
   btn.scrollIntoView({block:'nearest',inline:'nearest',behavior:motionOK()?'smooth':'instant'});
   if($('#items').getBoundingClientRect().top<0)scrollToMenu();
   break;case 'product':productSheet(id);break;
 case 'favorite':favorite(btn,id);break;
 case 'draft-minus':case 'draft-plus':draft.qty=Math.max(1,Math.min(20,draft.qty+(action==='draft-plus'?1:-1)));$('.sheet-foot').innerHTML=draftFoot();break;
 case 'add':addItem();break;case 'cart':showCart();break;case 'checkout':checkout();break;
 case 'cart-minus':case 'cart-plus':cart[id].qty=Math.min(20,cart[id].qty+(action==='cart-plus'?1:-1));cart=cart.filter(l=>l.qty>0);editedCart();showCart();break;
 }
});
document.addEventListener('click',e=>{
 const link=e.target.closest('a[href^="#"]');
 if(!link||link.hash!==location.hash)return;
 e.preventDefault();
 if(link.hash==='#menu')window.scrollTo({top:0,behavior:motionOK()?'smooth':'instant'});
 else window.scrollTo({top:0,behavior:motionOK()?'smooth':'instant'});
});
window.addEventListener('hashchange',render);
$('#brand-mark').innerHTML=mark();document.querySelectorAll('[data-icon]').forEach(s=>s.innerHTML=icon(s.dataset.icon));
render();


window.addEventListener('resize',syncRail);
service();
setInterval(service,60000);
animateBurger();
api('popular').then(list=>{
  bestSellers=list.filter(id=>getProduct(id)).slice(0,3);
  if(bestSellers.length&&onHome()&&category==='all'&&!query&&!dialog.open&&window.scrollY<50)drawGrid();
}).catch(()=>{ /* A seleção editorial funciona mesmo quando o ranking está indisponível. */ });
