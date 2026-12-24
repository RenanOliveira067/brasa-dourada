import {animateBurger} from './hero.js';
import {discountLabel,source,sellable,choices,describe,categories as originalCategories,money,unitPrice as price,subtotal as sum} from './catalog.js';
import {quote,DemoError,customers,addresses,payments,observations,indicators} from './shared/model.js';
import * as store from './shared/store.js';
import {icon,mark} from './icons.js';

const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
let categories=originalCategories,extras,data,products=[],deliveryFee=0,cart=[],favorites=[],category='all',query='',current='',draft=null,busy=false;
const getProduct=id=>products.find(p=>p.id===id);
const unitPrice=l=>price(l,products,extras);
const subtotal=items=>sum(items,products,extras);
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
  if(!data)return;
  const {opens,closes,eta}=data.settings;
  $('#service-eta').textContent=eta+'–'+(eta+15)+' min';
  const open=hour>=opens&&hour<closes;
  $('#open-state').textContent=open?'Aberto agora':hour<opens?'Abre às '+opens+'h':'Fechado agora';
  $('.service').classList.toggle('open',open);
}
function serviceSheet(){
  openSheet(headline('Funcionamento')+`<div class="sheet-body service-info">
    <p class="muted">Horários e prazos de demonstração para o portfólio.</p>
    <div>${icon('clock')}<span>Todos os dias<b>Das ${data.settings.opens}h às ${data.settings.closes}h · Cuiabá</b></span></div>
    <div>${icon('truck')}<span>Entrega em ${data.settings.eta}–${data.settings.eta+15} min<b>Taxa de ${money(deliveryFee)}</b></span></div>
    <div>${icon('shop')}<span>Retirada no balcão<b>Grátis</b></span></div>
    <div>${icon('bag')}<span>Pedido mínimo<b>Sem valor mínimo</b></span></div>
    </div>`);
}
function quickOrder(){
  if(cart.length){showCart();return}
  go('menu');
}
function card(p){
  const fav=favorites.includes(p.id);
  const popular=bestSellers.includes(p.id);
  const code=p.code?`<span class="menu-code">${p.code}</span>`:'';
  const ribbon=popular?`<span class="selling">${icon('flame',15)}Mais pedido</span>`:'';
  const gift=p.contents?`<span class="surprise">${icon('combo',16)}${p.servings===1?'Individual':p.servings+' lanches'}</span>`:'';
  const text=p.contents&&!p.parts?p.contents.join(' · '):describe(p);
  return `<article class="card ${p.contents?'offer-card':'menu-card'}">
    <button class="pic" data-action="product" data-id="${p.id}" aria-label="Ver ${esc(p.name)}">
      <img src="./assets/${p.photo||p.id}.webp" width="506" height="335" alt="${esc(p.name)}" loading="lazy" decoding="async">
    </button>
    <button class="heart" data-action="favorite" data-id="${p.id}" aria-label="${fav?'Remover dos':'Adicionar aos'} favoritos: ${esc(p.name)}" aria-pressed="${fav}">${icon('heart',18)}</button>
    <div class="card-copy">
      ${gift}${ribbon}
      <h3><button class="card-name" data-action="product" data-id="${p.id}">${code}${esc(p.name)}</button></h3>
      <p>${esc(text)}</p>
      <div class="card-foot"><span class="price">${money(p.price)}</span>
        <button class="plus" data-action="product" data-id="${p.id}" ${p.available?'':'disabled'} aria-label="${p.available?'Adicionar':'Indisponível'} ${esc(p.name)}">${p.available?icon('plus',19):'×'}<span>${p.available?'Adicionar':'Indisponível'}</span></button>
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
  if(p.category!==source(p).category)return p.category==='combo'?'promo':p.category;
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
  const haystack=fold([p.name,describe(p),p.tag,keywords[p.category],categories.find(c=>c[0]===p.category)?.[1]].join(' ')).replace(/[-–]/g,' ');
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
    const groups=[...sections,...categories.filter(c=>!['all','combo'].includes(c[0])&&!sections.some(s=>s[0]===c[0]))].map(s=>renderSection(s,result.filter(p=>sectionFor(p)===s[0])));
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
    <label class="search">${icon('search',19)}<input type="search" maxlength="80" autocomplete="off" spellcheck="false" id="search" aria-label="Buscar no cardápio" placeholder="Nome, ingrediente ou número" value="${esc(query)}"></label>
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
  store.rememberPage(page);
  if(page==='orders')receiptView();
  else drawMenu();
  window.scrollTo({top:0,behavior:'instant'});
  if(oldPage&&motionOK())$('#menu-section').animate([{opacity:.45,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:230});
}
const receiptView=()=>{
 const expanded=new Set([...document.querySelectorAll('.receipt details[open]')].map(el=>el.dataset.order));
 const orders=data.orders.filter(o=>!o.seed).reverse();
 $('#menu-section').innerHTML='<div class="section-head"><h2>Meus pedidos<span class="heading-mark">.</span></h2></div><div class="orders-grid" aria-live="polite"></div>';
 $('.orders-grid').innerHTML=orders.length?orders.map(o=>receipt(o,expanded.has(o.id))).join(''):empty('receipt','Seu primeiro pedido começa aqui','Escolha um item no cardápio para montar sua sacola.','home','Ver cardápio');
};
function receive(next,saved,kind,remote){
 const previous=data;
 data=next;extras=next.extras;
 categories=[originalCategories[0],...next.groups.filter(g=>g[3])];
 if(!categories.some(c=>c[0]===category)){category='all';groupSize=0}
 products=next.products.map(p=>({...p,available:sellable(next,p)}));deliveryFee=next.settings.fee;
 cart=next.cart;favorites=saved;
 if(kind==='init'){
   bestSellers=indicators(data).ranking;
   if(!location.hash&&store.previousPage()!=='inicio')history.replaceState(null,'','#'+store.previousPage());
   render();service();return;
 }
 if(kind==='favorites'){
   if(current==='favorites')drawGrid();
   else document.querySelectorAll('.heart').forEach(el=>markFavorite(el));
   return;
 }
 const previousTop=bestSellers.join();
 bestSellers=indicators(data).ranking;
 const reset=['remove','reset'].includes(kind);
 if(reset){
   draft=null;category='all';query='';groupSize=0;
   if(dialog.open)dialog.close();
   if($('#search'))$('#search').value='';
 }else if(remote&&dialog.open){
   if(previous.cartId!==data.cartId||kind==='catalog'||kind==='settings'){
     dialog.close();draft=null;toast('A loja foi atualizada em outra aba. Revise a sacola.');
   }else if(draft)draft.version=store.version();
 }
 service();syncNav();
 if(current==='orders')receiptView();
 else if(reset||kind==='catalog'||JSON.stringify(previous.groups)!==JSON.stringify(data.groups))drawMenu();
 else if(previousTop!==bestSellers.join()||JSON.stringify(previous.products)!==JSON.stringify(data.products))drawGrid();
}
function markFavorite(el){
 const p=getProduct(el.dataset.id);
 if(!p)return;
 const active=favorites.includes(p.id);
 el.setAttribute('aria-pressed',String(active));
 el.setAttribute('aria-label',(active?'Remover dos':'Adicionar aos')+' favoritos: '+p.name);
}
function favorite(btn,id){
 favorites=store.toggleFavorite(id);
 if(current==='favorites'){drawGrid();return}
 document.querySelectorAll('.heart').forEach(markFavorite);
 if(motionOK())btn.querySelector('svg').animate([{transform:'scale(.78)'},{transform:'scale(1.32)'},{transform:'scale(1)'}],{duration:320});
}
function confirmReset(kind){
 const reset=kind==='reset';
 const title=reset?'Restaurar demonstração':'Remover dados locais';
 const text=reset?'Os produtos, preços e pedidos de exemplo voltarão ao estado inicial. Seus pedidos de teste, favoritos e sacola serão removidos.':
   'Os dados desta demonstração serão removidos deste navegador. Ao recarregar, a loja começará com novos dados de exemplo. Outros projetos não serão alterados.';
 openSheet(headline(title)+`<div class="sheet-body demo-confirm"><p>${text}</p><p class="error" role="alert"></p>
 <button class="primary" data-action="confirm-demo" data-id="${kind}">${title}</button>
 <button class="secondary" data-action="close">Cancelar</button></div>`);
}
async function perform(task){
 if(busy)return;
 busy=true;
 try{await task()}catch(e){
   const message=e instanceof DemoError?e.message:'Não foi possível concluir. Confira a demonstração e tente novamente.';
   if(dialog.open){
     let area=sheet.querySelector('[role="alert"]');
     if(!area){area=document.createElement('p');area.className='demo-notice';area.setAttribute('role','alert');sheet.prepend(area)}
     area.textContent=message;
     area.scrollIntoView({block:'nearest'});
   }else toast(message);
 }finally{busy=false}
}
function receipt(o,open){
 return `<article class="receipt"><details data-order="${o.id}" ${open?'open':''}><summary><span><strong>Pedido nº ${esc(o.number)}</strong><small>${new Date(o.created).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})} · ${o.mode==='delivery'?'Entrega':'Retirada'}</small></span><span><b>${money(o.total)}</b><small class="status">${esc(o.status)}</small></span></summary><div><ol class="tracking">${o.history.map(h=>`<li>${esc(h.status)} <time>${new Date(h.at).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</time></li>`).join('')}</ol>
 ${o.driver?'<p>'+esc(o.driver)+'</p>':''}<ul>${o.lines.map(l=>`<li>${l.qty} × ${esc(l.name)} · ${money(l.unit*l.qty)}${l.options?.length?`<small>${esc(l.options.map(v=>v.name).join(', '))}</small>`:''}${l.notes.length?`<small>${esc(l.notes.join(', '))}</small>`:''}</li>`).join('')}</ul>${o.code?`<div class="summary-row"><span>${o.code}</span><b>− ${money(o.discount)}</b></div>`:''}<div class="summary-row"><span>${o.mode==='delivery'?'Taxa de entrega':'Retirada'}</span><span>${money(o.fee)}</span></div><div class="summary-row"><span>Pagamento simulado</span><b>${esc(o.payment)}</b></div></div></details></article>`;
}
function stepper(qty,kind,idx=''){return `<div class="stepper"><button data-action="${kind}-minus" data-id="${idx}" aria-label="${kind==='cart'&&qty===1?'Remover item':'Diminuir quantidade'}" ${kind==='draft'&&qty===1?'disabled':''}>${icon(kind==='cart'&&qty===1?'bin':'minus',16)}</button><b>${qty}</b><button data-action="${kind}-plus" data-id="${idx}" aria-label="Aumentar quantidade" ${qty>=20?'disabled':''}>${icon('plus',16)}</button></div>`}
function draftFoot(){return `${stepper(draft.qty,'draft')}<button class="primary" data-action="add">Adicionar · ${money(unitPrice(draft)*draft.qty)}</button>`}
function productSheet(id){
  const p=getProduct(id);
  if(!p?.available){toast('Produto indisponível no momento.');return}
  draft={id,qty:1,extras:[],notes:[],version:store.version()};
  const opts=choices(p,extras);
  const contents=p.contents&&!p.parts?`<ul class="contents">${p.contents.map(s=>`<li>${icon('check',17)}${esc(s)}</li>`).join('')}<li>${icon('gift',17)}Surpresinha inclusa</li></ul>`:`<p class="description">${esc(describe(p))}</p>`;
  const options=opts.map(k=>`<label class="opt"><input type="checkbox" name="extra" value="${k}">${extras[k].name}<small>+ ${money(extras[k].price)}</small></label>`).join('');
  const additional=opts.length?`<details class="extra-list" ${opts.length<=4?'open':''}>
      <summary>Adicionais <small id="extra-count">Opcionais</small></summary>
      ${p.contents?'<p>Os adicionais são cobrados uma vez por combo. Indique o lanche nas observações.</p>':''}
      ${options}
    </details>`:'';
  openSheet(`<div class="detail-pic"><img src="./assets/${p.photo||p.id}.webp" alt="${esc(p.name)}">${closeButton}</div>
    <div class="detail-body">
      <div class="detail-title"><h2 id="sheet-title">${p.code?`<span class="menu-code">${p.code}</span>`:''}${esc(p.name)}</h2><span class="price">${money(p.price)}</span></div>
      ${contents}${additional}
      ${p.category==='drink'?'':`<details class="note-options"><summary>Preferências <span class="optional">(opcional)</span></summary>
        ${observations.map(note=>`<label class="opt"><input type="checkbox" name="note" value="${esc(note)}">${esc(note)}</label>`).join('')}
      </details>`}
    </div><div class="sheet-foot">${draftFoot()}</div>`);
}

function showCart(){
 openSheet(headline('Sua sacola')+(cart.length?`<div class="sheet-body">${cart.map((l,i)=>`<div class="cart-row"><img src="./assets/${getProduct(l.id).photo||l.id}.webp" alt=""><div><h3>${esc(getProduct(l.id).name)}${getProduct(l.id).available&&!l.extras.some(k=>!choices(getProduct(l.id),extras).includes(k))?'':' · Indisponível'}</h3><small>${esc(l.extras.map(k=>extras[k].name).join(', '))}</small><small>${esc(l.notes.join(', '))}</small>${stepper(l.qty,'cart',i)}</div><b>${money(unitPrice(l)*l.qty)}</b></div>`).join('')}<div class="summary-row total"><span>Subtotal</span><span>${money(subtotal(cart))}</span></div></div><div class="sheet-foot">${button('checkout','Continuar pedido','primary')}</div>`:empty('bag','Sua sacola está vazia','Escolha um hambúrguer ou um acompanhamento.','home','Ver cardápio')));
}
function addItem(){
 if(!draft)return;
 const item={...draft,notes:[...sheet.querySelectorAll('[name=note]:checked')].map(el=>el.value)};
 return perform(async()=>{
   await store.addItem(item,draft.version);
   draft=null;dialog.close();toast('Item adicionado à sacola');
   if(motionOK())$('#top-bag').animate([{transform:'scale(1)'},{transform:'scale(1.07)'},{transform:'scale(1)'}],{duration:340});
 });
}
function options(values){return values.map(v=>`<option>${esc(v)}</option>`).join('')}
function checkout(){
 if(!cart.length)return;
 if(cart.some(l=>!getProduct(l.id).available||l.extras.some(k=>!choices(getProduct(l.id),extras).includes(k)))){
   const msg='Remova os itens ou adicionais indisponíveis e revise a sacola.';
   if(!sheet.querySelector('[role=alert]')){
     const alert=document.createElement('p');alert.className='demo-notice';alert.setAttribute('role','alert');
     alert.textContent=msg;sheet.querySelector('.sheet-body').prepend(alert);
   }
   dialog.scrollTop=0;return;
 }
 const cartId=data.cartId;
 openSheet(headline('Finalizar pedido')+`<form class="order-form" id="checkout" autocomplete="off">
 <p class="demo-notice">Ambiente demonstrativo. Todos os pedidos, pagamentos e dados de clientes são fictícios. Nenhuma compra real será realizada.</p>
 <fieldset><legend>Como deseja receber?</legend><div class="seg">
 <label><input type="radio" name="mode" value="pickup" checked>${icon('shop',18)}Retirada</label>
 <label><input type="radio" name="mode" value="delivery">${icon('truck',18)}Entrega</label></div></fieldset>
 <button type="button" class="secondary" id="demo-fill" data-action="fill">Preencher dados demonstrativos</button>
 <label class="field-label" for="demo-person">Cliente fictício</label>
 <select id="demo-person" class="form-field" required autocomplete="off"><option value="">Selecione um cliente</option>${options(customers)}</select>
 <div id="address-block" hidden><label class="field-label" for="demo-place">Endereço fictício</label>
 <select id="demo-place" class="form-field" autocomplete="off"><option value="">Escolha um destino</option>${options(addresses)}</select></div>
 <label class="field-label" for="demo-pay">Pagamento simulado</label>
 <select id="demo-pay" class="form-field" autocomplete="off">${options(payments)}</select>
 <label class="field-label" for="coupon">Cupom demonstrativo</label>
 <select class="form-field" id="coupon" autocomplete="off"></select>
 <div id="totals"></div><p class="error" id="form-error" role="alert"></p>
 <button type="submit" class="primary">Confirmar pedido fictício</button>
 <button type="button" data-action="cart" class="link-btn">Voltar à sacola</button></form>`);
 updateTotals();
 const form=$('#checkout');
 form.addEventListener('submit',e=>{
   e.preventDefault();
   perform(async()=>{
     const submit=form.querySelector('[type=submit]');
     submit.disabled=true;
     const mode=form.elements.mode.value;
     const details={mode,code:$('#coupon').value||null,customer:$('#demo-person').value,address:mode==='delivery'?$('#demo-place').value:null,payment:$('#demo-pay').value};
     try{
       const o=await store.checkout(details,store.version(),cartId);
       openSheet(headline('Pedido simulado')+`<div class="empty"><span class="success-icon">${icon('check',34)}</span>
       <h3>Pedido nº ${o.number}</h3><p>Pedido realizado com sucesso na demonstração. Nenhum pedido real foi enviado.</p>
       <p>${o.mode==='delivery'?'Entrega':'Retirada na loja'} · ${money(o.total)}<br>Pagamento simulado · ${esc(o.payment)}</p>
       ${button('orders','Ver meus pedidos','primary')}</div>`);
     }finally{submit.disabled=false}
   });
 });
}
function updateTotals(){
 const delivery=$('#checkout').elements.mode.value==='delivery';
 $('#address-block').hidden=!delivery;$('#demo-place').required=delivery;
 const coupon=$('#coupon'),previous=coupon.value;
 coupon.innerHTML='<option value="">Sem cupom</option>'+data.coupons.map(p=>{
   try{quote(data,cart,delivery,p.code)}catch{return ''}
   return `<option value="${p.code}">${p.code} · ${discountLabel(p)}</option>`;
 }).join('');
 if([...coupon.options].some(o=>o.value===previous))coupon.value=previous;
 const {gross:sub,fee,discount,total}=quote(data,cart,delivery,coupon.value||null);

 $('#totals').innerHTML=`<div class="summary-row"><span>Subtotal</span><b>${money(sub)}</b></div>
 <div class="summary-row"><span>${delivery?'Taxa de entrega':'Retirada'}</span><b>${fee?money(fee):'Grátis'}</b></div>
 ${discount?`<div class="summary-row"><span>Desconto</span><b>− ${money(discount)}</b></div>`:''}
 <div class="summary-row total"><span>Total</span><span>${money(total)}</span></div>`;
}
document.addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value.slice(0,80);drawGrid()}});
document.addEventListener('change',e=>{if(e.target.name==='extra'){draft.extras=[...sheet.querySelectorAll('[name=extra]:checked')].map(el=>el.value);
 const chosen=draft.extras.length;
 $('#extra-count').textContent=chosen?(chosen===1?'1 selecionado':chosen+' selecionados'):'Opcionais';
 $('.sheet-foot').innerHTML=draftFoot()}if(e.target.name==='mode'||e.target.id==='coupon')updateTotals()});
dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
dialog.addEventListener('click',e=>{if(e.target===dialog&&!busy){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-action]');if(!btn||busy||!data)return;const {action,id}=btn.dataset;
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
 case 'fill':
   $('#demo-person').selectedIndex=1+Math.floor(Math.random()*customers.length);
   $('#demo-place').selectedIndex=1+Math.floor(Math.random()*addresses.length);
   break;
 case 'cart-minus':case 'cart-plus':
   perform(async()=>{await store.adjustItem(Number(id),action==='cart-plus'?1:-1);showCart()});break;
 case 'reset-demo':case 'remove-demo':confirmReset(action==='reset-demo'?'reset':'remove');break;
 case 'confirm-demo':perform(async()=>{
   const saved=await store.restore(id,true);
   toast(!saved?'Confira o aviso sobre o armazenamento.':id==='reset'?'Demonstração restaurada.':'Dados locais removidos.');
 });break;
 }
});
document.addEventListener('click',e=>{
 const link=e.target.closest('a[href^="#"]');
 if(!link||link.hash!==location.hash)return;
 e.preventDefault();
 if(link.hash==='#menu')window.scrollTo({top:0,behavior:motionOK()?'smooth':'instant'});
 else window.scrollTo({top:0,behavior:motionOK()?'smooth':'instant'});
});
window.addEventListener('hashchange',()=>{if(data)render()});
$('#brand-mark').innerHTML=mark();document.querySelectorAll('[data-icon]').forEach(s=>s.innerHTML=icon(s.dataset.icon));
animateBurger();
await store.start(receive);
window.addEventListener('resize',syncRail);
setInterval(service,60000);
