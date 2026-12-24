import {mark} from '../icons.js';
import {glyph as icon} from './icons.js';
import {areas} from './areas.js';
import {DemoError,statuses} from '../shared/model.js';
import {start,getProfile,setProfile,restore,configure,offer,editMenu,assign,changeStatus,version} from '../shared/store.js';

import {promoData,editor,readMenu,elapsed,view,ui,updateUI,resetUI} from './views.js';
let state;
const app=document.querySelector('#app');
const drawer=document.querySelector('#drawer');
const reset=document.querySelector('#reset');
const notice=document.querySelector('#notice');
let role=null, compact=false, switching=false, saving=false, timer;
const shop=`<a class="shop" href="../" target="_blank" rel="noopener noreferrer">${icon('shop',18)}Ver loja${icon('external',14)}</a>`;
const brand=`<div class="brand" aria-label="Brasa Dourada Hamburgueria">${mark()}<div class="wordmark">BRASA <b>DOURADA</b><small>HAMBURGUERIA</small></div></div>`;
const demo='<span class="demo"><span>Demonstração <span>dados fictícios</span></span></span>';
const art=a=>`<img class="art" src="./${a.art}.svg" alt="" width="240" height="210" draggable="false">`;
const restoreControl=`<button class="restore" data-action="restore" title="Restaurar demonstração" aria-label="Restaurar demonstração">${icon('restore')}<span>Restaurar demonstração</span></button>`;
const change=`<button class="switch" data-action="switch" title="Alternar perfil" aria-label="Alternar perfil">${icon('switch',18)}<span>Alternar perfil</span></button>`;

function message(text){
  clearTimeout(timer);
  notice.textContent=text;
  timer=setTimeout(()=>{notice.textContent=''},3800);
}
function choose(){
  return `<header class="access-bar"><div>${brand}${demo}${shop}</div></header>
    <main class="access">
      <div class="intro">
        <span class="eyebrow">Painel de gestão<span> · Demonstração</span></span>
        <h1 tabindex="-1">${role?'Alternar perfil':'Escolha seu perfil'}<em>.</em></h1>
        <p>Explore as funções de cada equipe.</p>
      </div>
      <div class="profiles">
      ${areas.map((a,i)=>`<article class="profile-card">
        <div class="card-text">
          <h2>${a.name}</h2>
          <p>${a.description}</p>
          <button class="access-btn" data-profile="${i}" aria-label="Acessar como ${a.name}">${role===a?'Voltar ao painel':'Acessar painel'}${icon('enter',17)}</button>
        </div>${art(a)}
      </article>`).join('')}
      </div>
      <p class="footnote">${icon('info',16)}<span>Sem login. O perfil escolhido vale apenas nesta aba.</span></p>
    </main>`;
}
function navLink(key,symbol,label,current,short=label){
  return `<a class="nav-link" href="#${key}" title="${label}" aria-label="${label}" ${current===key?'aria-current="page"':''}>${icon(symbol)}<span>${short}</span></a>`;
}
function navigation(current){
  let group='';
  return `<nav aria-label="Navegação do perfil">${navLink('inicio','home','Início',current)}
    ${role.modules.map(m=>{
      let heading='';
      if(group!==m.group){group=m.group;heading=`<div class="group">${group}</div>`}
      return heading+navLink(m.id,m.symbol,m.name,current);
    }).join('')}</nav>`;
}
function mobileBar(current){
  const links=role.modules.slice(0,2);
  const labels={fila:'Fila',atribuidas:'Minhas',disponiveis:'Coletas',preparo:'Preparo'};
  return `<nav class="bottom" aria-label="Atalhos do painel">
    ${navLink('inicio','home','Início',current)}
    ${links.map(m=>navLink(m.id,m.symbol,m.name,current,labels[m.id])).join('')}
    <button data-action="drawer" aria-label="Abrir menu" aria-haspopup="dialog" class="nav-link ${current!=='inicio'&&!links.some(m=>m.id===current)?'selected':''}">${icon('menu')}Menu</button>
  </nav>`;
}
function openDrawer(){
  drawer.innerHTML=`<div class="drawer-top">${brand}<button class="square" data-action="dismiss" aria-label="Fechar menu">${icon('x')}</button></div>
    ${navigation(currentModule()?.id||'inicio')}
    <div class="drawer-bottom">${change}${shop}${restoreControl}</div>`;
  drawer.showModal();
}
function overview(){
  const owner=role===areas[0];
  const links=owner?['dashboard','pedidos','cozinha','entregas','produtos','financeiro'].map(k=>role.modules.find(m=>m.id===k)):role.modules;
  return `<section class="hero">
      <div class="hero-text"><span class="eyebrow">${icon(role.icon,18)}${role.name}</span>
      <h1 tabindex="-1">${role.title}<em>.</em></h1>
      <p>${role.intro}</p></div>${art(role)}
    </section>
    <section aria-labelledby="areas">
      <div class="section-heading"><h2 id="areas">${owner?'Acessos rápidos':'Áreas de trabalho'}</h2></div>
      <div class="shortcuts ${links.length===4?'pairs':''}">
      ${links.map(m=>`<a href="#${m.id}" class="tile">
        <div class="tile-cap"><div class="symbol">${icon(m.symbol,24)}</div>${icon('arrow',18)}</div>
        <div><h3>${m.name}</h3><p>${m.summary}</p></div></a>`).join('')}
      </div>
    </section>
    ${owner?`<button class="more" data-action="drawer" aria-haspopup="dialog">${icon('grid',17)}Todas as áreas</button>`:''}`;
}
function modulePage(m){
  const output=view(m.id,state,role.name);
  return '<section class="live" id="live">'+output+'</section>';
}
// O fragmento só seleciona uma entrada já definida para o perfil desta aba.
function currentModule(){return role?.modules.find(m=>m.id===location.hash.slice(1))}
function panel(m){
  const current=m?.id||'inicio';
  return `<div class="layout ${compact?'compact':''}">
    <aside class="side" id="side">
      <div class="side-brand">${brand}</div>${navigation(current)}
      <div class="side-base">${restoreControl}</div>
    </aside>
    <div class="workspace">
      <header class="bar">
        <button class="square collapse" data-action="collapse" aria-controls="side" aria-expanded="${!compact}" aria-label="${compact?'Expandir':'Recolher'} menu">${icon('sidebar',21)}</button>
        <span class="bar-title">Painel de gestão</span>
        <div class="mobile-brand">${brand}</div>${demo}
        <div class="head-actions">${shop}<div class="role-label">${icon(role.icon,19)}${role.name}</div>${change}</div>
      </header>
      <main class="content">
        <div class="mobile-info">${demo}<button class="square" data-action="switch" aria-label="Alternar perfil">${icon('switch',18)}${m?role.name:'Alternar perfil'}</button></div>
        ${m?modulePage(m):overview()}
      </main>
      ${mobileBar(current)}
    </div>
  </div>`;
}
function render(focus=true){
  if(drawer.open)drawer.close();
  const selecting=!role||switching;
  const m=currentModule();
  const scroll=app.querySelector('.side nav')?.scrollTop||0;
  // A rota só seleciona módulos internos. Textos persistidos passam pelas listas fechadas do modelo.
  app.innerHTML=selecting?choose():panel(m);
  document.title=(selecting?'Escolha de perfil':(m?.name||role.title)+' · '+role.name)+' | Brasa Dourada';
  const side=app.querySelector('.side nav');
  if(side){
    side.scrollTop=scroll;
    const link=side.querySelector('[aria-current]');
    if(link&&(link.offsetTop<scroll||link.offsetTop+link.offsetHeight>side.clientHeight+scroll))side.scrollTop=link.offsetTop;
  }
  window.scrollTo(0,0);
  if(focus)app.querySelector('h1').focus({preventScroll:true});
}
function redraw(){
  const m=currentModule(),live=document.querySelector('#live');
  if(!live||!m||switching)return;
  const open=[...live.querySelectorAll('details[open]')].map(e=>e.id);
  live.innerHTML=view(m.id,state,role.name);
  for(const id of open){const target=document.getElementById(id);if(target)target.open=true}
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-ui]');
  if(b&&!b.disabled){
    updateUI(b.dataset.ui,b.dataset.value);
    redraw();
    const control=[...document.querySelectorAll('[data-ui]')].find(x=>x.dataset.ui===b.dataset.ui&&x.dataset.value===b.dataset.value&&x.matches('.plot button')===b.matches('.plot button'));
    control?.focus({preventScroll:true});
  }
});
const modal=document.querySelector('#editor');
async function execute(work,success){
  if(saving)return;
  saving=true;
  try{
    await work();
    modal.close();message(success);
  }catch(e){
    const msg=e instanceof DemoError?e.message:'Não foi possível salvar a mudança.';
    if(modal.open)modal.querySelector('[role=alert]').textContent=msg;
    else message(msg);
  }finally{saving=false}
}
function ask(title,body,label,save){
  modal.innerHTML=`<form id="edit-form" autocomplete="off"><h2>${title}</h2>${body}<p role="alert"></p>
    <div class="choices"><button class="quiet" type="button" id="dismiss-editor">Voltar</button>
    <button class="primary" type="submit">${label}</button></div></form>`;
  modal.querySelector('#dismiss-editor').onclick=()=>modal.close();
  modal.querySelector('form').onsubmit=e=>{e.preventDefault();save(new FormData(e.target))};
  if(modal.querySelector('[name=type]')){
    const type=modal.querySelector('[name=type]'),value=modal.querySelector('[name=value]');
    type.onchange=()=>{
      value.disabled=type.value==='shipping';
      value.parentElement.hidden=value.disabled;
      const fixed=type.value==='amount';
      value.step=fixed?'.01':'1';value.min=fixed?'.01':'1';value.max=fixed?'1000':'100';
    };
    type.onchange();
  }
  modal.showModal();
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-step]');
  if(!b||saving)return;
  const card=b.closest('[data-order]'),id=card.dataset.order;
  const next=Number(b.dataset.step),expected=version();
  const o=state.orders.find(x=>x.id===id);
  const driver=next===5?o.driver||state.drivers[+ui.driver]:null;
  const commit=()=>execute(()=>changeStatus(id,statuses[next],driver,expected),'Pedido #'+o.number+' · '+statuses[next]);
  if(next>=6)ask(b.textContent+'?', '<p>Pedido #'+o.number+' · Esta ação encerra o pedido fictício.</p>','Confirmar',commit);
  else commit();
});
function clearFragment(){history.replaceState(null,'',location.pathname)}
function pick(a){
  if(!a)return;
  resetUI();role=a;switching=false;
  setProfile(a.name);clearFragment();render();
}
async function resetDemo(){
  if(saving)return;
  saving=true;
  const button=reset.querySelector('[data-action="confirm"]');
  button.disabled=true;
  try{
    const saved=await restore('reset',true);
    message(saved?'Demonstração restaurada.':'Sessão reiniciada. Confira o aviso de armazenamento.');
  }catch{
    const alert=reset.querySelector('[role="alert"]');
    alert.hidden=false;alert.textContent='Não foi possível restaurar os dados. Verifique o espaço do navegador.';
  }finally{button.disabled=false;saving=false}
}
document.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]');
  if(link){
    if(drawer.open)drawer.close();
    if(link.hash===location.hash)render();
    return;
  }
  const button=e.target.closest('button');
  if(!button||saving)return;
  if(button.hasAttribute('data-profile'))return pick(areas[Number(button.dataset.profile)]);
  switch(button.dataset.action){
    case 'switch':switching=true;render();break;
    case 'collapse':{
      compact=!compact;
      app.querySelector('.layout').classList.toggle('compact',compact);
      button.setAttribute('aria-expanded',String(!compact));
      button.setAttribute('aria-label',(compact?'Expandir':'Recolher')+' menu');break;
    }
    case 'drawer':openDrawer();break;
    case 'dismiss':drawer.close();break;
    case 'restore':
      if(drawer.open)drawer.close();
      reset.querySelector('[role="alert"]').hidden=true;
      reset.showModal();break;
    case 'cancel':reset.close();break;
    case 'confirm':resetDemo();break;
  }
});
reset.addEventListener('cancel',e=>{if(saving)e.preventDefault()});
window.addEventListener('hashchange',()=>{switching=false;render()});
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&switching){switching=false;render()}
});
await start((_state,_favorites,kind,remote)=>{
  state=_state;
  if(kind==='init'){
    const name=getProfile();
    role=areas.find(a=>a.name===name)||null;
    render(false);
  }else if(kind==='reset'||kind==='remove'){
    modal.close();resetUI();reset.close();role=null;switching=false;compact=false;clearFragment();render();
    if(remote)message('Demonstração reiniciada em outra aba.');
  }else if(kind!=='favorites'&&kind!=='cart')redraw();
});

setInterval(()=>{
  if(!document.hidden)for(const el of document.querySelectorAll('[data-since]'))el.textContent=elapsed(Number(el.dataset.since));
},1000);

document.addEventListener('change',e=>{
  if(e.target.name==='driver'){ui.driver=Number(e.target.value);ui.dispatchPage=0;redraw()}
});
document.addEventListener('click',e=>{
  const card=e.target.closest('[data-assign]')?.closest('[data-order]');
  if(card){
    const driver=state.drivers[+card.querySelector('select').value]||null;
    execute(()=>assign(card.dataset.order,driver),'Atribuição atualizada.');
  }
});

function openEditor(kind,key){
  const expected=version();
  const [title,body,label='Salvar']=editor(kind,key,state);
  ask(title,body,label,f=>{
    if(kind==='new'){modal.close();openEditor('create',f.get('base'));return}
    if(kind==='settings'||kind==='team'){
      const patch=kind==='team'?{team:f.getAll('team').map(Number)}:
        {fee:Math.round(+f.get('fee')*100),opens:+f.get('opens'),closes:+f.get('closes'),eta:+f.get('eta')};
      execute(()=>configure(patch,expected),'Alterações salvas.');return;
    }
    if(kind==='offer'){execute(()=>offer(promoData(f),expected),'Promoção atualizada.');return}
    const data=readMenu(kind,key,f,state);
    execute(async()=>{
      await editMenu(kind==='create'?'product':kind,data,expected);
      if(kind==='create'||kind==='product'){
        ui.group='all';ui.item=kind==='create'?state.products.at(-1).id:key;
        redraw();
      }
    },'Cardápio atualizado.');
  });
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-edit]');
  if(b)openEditor(b.dataset.edit,b.dataset.key);
});
document.addEventListener('change',e=>{
  if(e.target.name==='customer'){ui.customer=e.target.value;ui.clientPage=0;redraw()}
  if(['item','group'].includes(e.target.name)){updateUI(e.target.name,e.target.value);redraw()}
});
