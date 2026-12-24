import {discountLabel,money,products,groups,pantry,labels,optionsFor,source,recipe,ingredients,productName} from '../catalog.js';
import {staff,shifts,codes,statuses,payments} from '../shared/model.js';
import {glyph} from './icons.js';

export const ui={};
export function resetUI(){
  for(const key of Object.keys(ui))delete ui[key];
  Object.assign(ui,{customer:'0',catalog:'products',group:'all',item:'all',driver:0,lane:'all',history:'all',page:0,days:7,metric:'total',point:null});
}
resetUI();
export function updateUI(k,v){
  if(k==='days'||k==='metric'){ui.point=null;ui.reportPage=0}
  if(['catalog','group','item'].includes(k))ui.menuPage=0;
  if(k==='group'||k==='catalog')ui.item='all';
  if(k==='history')ui.page=0;
  ui[k]=v; // As chaves vêm dos controles do próprio painel.
}
const day=86400000;
const date=new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'2-digit'}).format;
const time=new Intl.DateTimeFormat('pt-BR',{hour:'2-digit',minute:'2-digit'}).format;
const pic=p=>`<img src="../assets/${p.photo||p.id}.webp" alt="" loading="lazy" width="54" height="46">`;
const header=(title,sub,tools='')=>`<div class="live-head"><div><h1 tabindex="-1">${title}<em>.</em></h1><p>${sub}</p></div>${tools}</div>`;
const tabs=(key,opts)=>`<div class="segments">${opts.map(([v,t])=>`<button data-ui="${key}" data-value="${v}" aria-pressed="${String(ui[key])===String(v)}">${t}</button>`).join('')}</div>`;
const periods=()=>tabs('days',[[1,'24 h'],[7,'7 dias'],[30,'30 dias']]);
const empty=msg=>`<p class="blank">${msg}</p>`;
const row=(label,value)=>`<div class="line"><span>${label}</span><b>${value}</b></div>`;
const group=(title,body)=>`<section class="panel"><h2>${title}</h2>${body}</section>`;
const metrics=items=>`<div class="metrics">${items.map(([label,value,symbol])=>`<article class="panel"><div class="line"><span>${label}</span>${glyph(symbol,19)}</div><strong>${value}</strong></article>`).join('')}</div>`;
const sum=(rows,key)=>rows.reduce((n,x)=>n+x[key],0);
export function summary(s,days,now=Date.now()){
  const start=now-day*days, buckets=days===1?8:days;
  const sales=s.orders.filter(o=>o.status===statuses[6]&&o.history.at(-1).at>=start&&o.history.at(-1).at<=now);
  const points=Array.from({length:buckets},(_,i)=>{
    const end=start+(i+1)*days*day/buckets;
    return {label:days===1?time(end):date(end),total:0,count:0};
  });
  const counts=new Map();
  for(const o of sales){
    const point=points[Math.min(buckets-1,Math.floor((o.history.at(-1).at-start)*buckets/(days*day)))];
    point.total+=o.total;point.count++;
    for(const l of o.lines)counts.set(l.id,(counts.get(l.id)||0)+l.qty);
  }
  const total=sum(sales,'total');
  return {sales,points,total,average:sales.length?Math.round(total/sales.length):0,
    ranking:[...counts].sort((a,b)=>b[1]-a[1]),active:s.orders.filter(o=>statuses.indexOf(o.status)<6)};
}
function chart(points){
  const k=ui.metric,peak=Math.max(1,...points.map(p=>p[k]));
  const i=ui.point===null?points.length-1:Number(ui.point),p=points[i];
  const amount=x=>k==='total'?money(x):x+' pedidos';
  const xy=points.map((p,j)=>[(j+.5)*700/points.length,151-p[k]*136/peak]);
  const path=xy.map(([x,y],i)=>i?'L'+x+' '+y:'M'+x+' '+y).join(' ');
  return `<div class="panel trend">
    <div class="spread"><h2>Evolução das vendas</h2>${tabs('metric',[['total','Receita'],['count','Pedidos']])}</div>
    <div class="legend spread"><span role="status">Até ${p.label} · <b>${amount(p[k])}</b></span>
      <div class="arrows">${[-1,1].map(dir=>`<button aria-label="Intervalo ${dir===1?'seguinte':'anterior'}" data-ui="point" data-value="${(i+points.length+dir)%points.length}">${glyph(dir===1?'arrow':'back',16)}</button>`).join('')}</div></div>
    <div class="plot ${points.length>10?'dense':''}">
      <svg viewBox="0 0 700 160" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="ember" x2="0" y2="1"><stop stop-color="#ff7629" stop-opacity=".35"/><stop offset="1" stop-color="#ff7629" stop-opacity="0"/></linearGradient></defs>
      <path d="M0 15H700M0 60H700M0 105H700M0 151H700" stroke="#ffffff27" stroke-dasharray="5 6"/>
      <path d="${path} V158 H${xy[0][0]} Z" fill="url(#ember)"/>
      <path d="${path}" fill="none" stroke="#ff7629" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
      </svg>
      ${points.map((pt,j)=>`<button data-ui="point" data-value="${j}" aria-pressed="${i===j}" aria-label="Até ${pt.label}, ${amount(pt[k])}" title="${pt.label} · ${amount(pt[k])}"><svg viewBox="0 0 20 160" width="20" height="160"><circle cx="10" cy="${xy[j][1]}" r="5"/></svg><small>${points.length>10&&j%5&&j!==29?'':pt.label}</small></button>`).join('')}
    </div></div>`;
}
function methods(sales){
  const parts=payments.map(method=>sum(sales.filter(o=>o.payment===method),'total'));
  let offset=0;
  const total=sum(sales,'total');
  return group('Pagamentos simulados',`<div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true">
    <circle cx="60" cy="60" r="49" stroke="#333"/>
    ${parts.map((part,i)=>{
      const size=total?part/total*100:0;
      const arc=`<circle class="tone${i}" cx="60" cy="60" r="49" pathLength="100" stroke-dasharray="${size} 100" stroke-dashoffset="-${offset}"/>`;
      offset+=size;return arc;
    }).join('')}</svg><strong>${sales.length}<small>vendas</small></strong></div>`+
    parts.map((v,i)=>row(`<i class="dot tone${i}"></i>${payments[i]}`,money(v))).join(''));
}
function dashboard(s){
  const {total,sales,points,average,ranking,active}=summary(s,+ui.days);
  return header('Dashboard','Vendas concluídas no período e operação atual.',periods())+
    metrics([['Faturamento',money(total),'cash'],['Concluídos',sales.length,'ready'],['Ticket médio',money(average),'orders'],['Em aberto agora',active.length,'history']])+
    `<div class="duo wide">${chart(points)}${methods(sales)}</div>
    <div class="duo">${group('Mais vendidos',ranking.slice(0,5).map(([id,n])=>{
      const p=s.products.find(p=>p.id===id);
      return `<div class="line">${pic(p)}<span>${p.name}</span><b>${n} un.</b></div>`;
    }).join('')||empty('Sem vendas neste período.'))}
    ${group('Últimos pedidos',s.orders.slice(-5).reverse().map(o=>`<div class="line"><strong>#${o.number}</strong><span>${o.status}</span><b>${money(o.total)}</b></div>`).join('')+'<a class="more" href="#pedidos">Abrir central de pedidos</a>')}</div>`;
}
export function view(key,s,role){
  if(['cozinha','fila','bancada','prontos','preparo'].includes(key))return kitchen(s,key);
  if(['entregas','balcao','disponiveis','atribuidas','concluidas'].includes(key))return dispatch(s,key);
  if(key==='pedidos')return board(s);
  if(key==='historico')return archive(s);
  if(key==='financeiro'||key==='relatorios')return reports(s,key);
  if(key==='clientes')return clients(s);
  if(key==='equipe')return team(s);
  if(key==='ajustes')return settings(s);
  if(key==='ofertas')return offers(s);
  if(key==='produtos')return catalog(s);
  if(key==='dashboard')return dashboard(s);
}

const phase=o=>statuses.indexOf(o.status);
const mode=o=>o.mode==='pickup'?'Retirada':'Entrega';
const act=(attr,label,kind='')=>`<button class="act ${kind}" ${attr}>${label}</button>`;
const step=(n,label,kind='hot')=>act('data-step="'+n+'"',label,kind);
const tag=(o)=>`<span class="tag stage${phase(o)}">${o.status}</span>`;
const history=o=>o.history.map(h=>row(h.status,date(h.at)+' · '+time(h.at))).join('');
function record(o){
  return `<details id="record-${o.id}"><summary>Detalhes e histórico</summary>
    ${o.address?row('Destino',o.address):''}${o.driver?row('Entrega',o.driver):''}
    ${row('Pagamento simulado',o.payment)}${row('Subtotal',money(o.gross))}
    ${row('Taxa',money(o.fee))}${o.code?row(o.code,'− '+money(o.discount)):''}
    ${row('Total',money(o.total))}${history(o)}
    </details>`;
}
function ticket(o,actions='',prep=false,recipes=null){
  return `<article class="ticket panel" data-order="${o.id}">
    <div class="spread"><h3>#${o.number}</h3>${tag(o)}</div>
    <p>${mode(o)} · ${date(o.created)} às ${time(o.created)}</p>
    <p>${o.customer}</p>
    ${prep?`<div class="timer">${glyph('history',16)}<span data-since="${o.history.at(-1).at}">${elapsed(o.history.at(-1).at)}</span> nesta etapa</div>`:''}
    ${o.lines.map(l=>`<div class="dish"><strong>${l.qty} × ${l.name}</strong>
      ${recipes?'<p>'+recipes(l)+'</p>':''}
      ${l.options.length?'<p>+ '+l.options.map(v=>v.name).join(', ')+'</p>':''}
      ${l.notes.length?'<b>'+l.notes.join(' · ')+'</b>':''}</div>`).join('')}
    ${prep?'':row('Total',money(o.total))+record(o)}
    ${actions?'<div class="actions">'+actions+'</div>':''}</article>`;
}
function board(s){
  const active=s.orders.filter(o=>phase(o)<6).reverse();
  const lanes=[['Novos',[0]],['Aceitos',[1]],['Na cozinha',[2]],['Expedição',[3,4,5]]];
  return header('Central de pedidos',active.length+' em aberto · Atualização entre abas',`<a class="quiet" href="#historico">${glyph('history',17)} Histórico</a>`)+
    tabs('lane',[['all','Todos'],...lanes.map(([label],i)=>[i,label])])+
    `<div class="board ${ui.lane==='all'?'':'solo'}">${lanes.map(([title,steps],i)=>{
      if(ui.lane!=='all'&&+ui.lane!==i)return '';
      const orders=active.filter(o=>steps.includes(phase(o)));
      return `<section class="lane"><h2><i class="dot stage${steps[0]}"></i>${title}<span>${orders.length}</span></h2>
      <div class="tickets">${orders.map(o=>{
        const st=phase(o);
        const main=st===3&&o.mode==='pickup'?step(4,'Chamar para retirada'):st===4?step(6,'Confirmar retirada'):st===0?step(1,'Aceitar'):st===1?step(2,'Enviar à cozinha'):'';
        return ticket(o,main+step(st===0?7:8,st===0?'Recusar':'Cancelar','danger'));
      }).join('')||empty('Sem pedidos')}</div></section>`;
    }).join('')}</div>`;
}
function paged(rows,draw,key='page',size=9){
  if(!rows.length)return empty('Nenhum resultado neste filtro.');
  const max=Math.ceil(rows.length/size),page=Math.min(max-1,+ui[key]||0);
  const control=(dir,label)=>act(`data-ui="${key}" data-value="${page+dir}" ${page+dir<0||page+dir>=max?'disabled':''}`,label);
  return (max>1?`<div class="pager">${control(-1,'Anterior')}<span>${page+1} / ${max}</span>${control(1,'Próxima')}</div>`:'')+draw(rows.slice(page*size,(page+1)*size));
}
function archive(s){
  const orders=s.orders.filter(o=>phase(o)>=6&&(ui.history==='all'||phase(o)===+ui.history)).reverse();
  return header('Histórico',orders.length+(orders.length===1?' pedido encerrado':' pedidos encerrados'))+tabs('history',[['all','Todos'],[6,'Concluídos'],[7,'Recusados'],[8,'Cancelados']])+
    paged(orders,list=>`<div class="tickets">${list.map(o=>ticket(o)).join('')}</div>`);
}

export function elapsed(start){
  const sec=Math.max(0,Math.floor((Date.now()-start)/1000));
  return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
}
function kitchen(s,key){
  const [title,filter]={
    cozinha:['Gestão da cozinha',[1,2,3]],fila:['Fila de preparo',[1,2]],bancada:['Bancada',[2]],
    prontos:['Prontos',[3]],preparo:['Em preparo',[2,3]]
  }[key];
  const orders=s.orders.filter(o=>filter.includes(phase(o))).sort((a,b)=>a.created-b.created);
  return header(title,'Comandas em ordem de chegada · '+orders.length+' na lista')+
    `<div class="tickets">${orders.map(o=>{
      const st=phase(o);
      const buttons=key==='preparo'?'':st===1?step(2,'Iniciar preparo'):st===2?step(3,'Marcar como pronto'):'';
      return ticket(o,buttons,true,l=>l.parts?l.parts.join(' · '):source(l).description);
    }).join('')||empty('Nenhuma comanda nesta etapa.')}</div>`;
}

const select=(name,label,entries,value)=>`<label class="control">${label}<select name="${name}">${entries.map(([v,text])=>`<option value="${v}" ${String(v)===String(value)?'selected':''}>${text}</option>`).join('')}</select></label>`;
function dispatch(s,key){
  const mine=s.drivers[+ui.driver];
  const owner=key==='entregas',counter=key==='balcao',driver=!owner&&!counter;
  const title={entregas:'Gestão de entregas',balcao:'Retiradas',disponiveis:'Coletas disponíveis',atribuidas:'Minhas entregas',concluidas:'Concluídas'}[key];
  const orders=s.orders.filter(o=>{
    const st=phase(o);
    if(counter)return o.mode==='pickup'&&[3,4].includes(st);
    if(o.mode!=='delivery')return false;
    if(owner)return [3,5].includes(st);
    if(key==='disponiveis')return st===3&&!o.driver;
    return o.driver===mine&&(key==='concluidas'?st===6:[3,5].includes(st));
  }).reverse();
  const options=s.drivers.map((name,i)=>[i,name]);
  return header(title,orders.length+(orders.length===1?' pedido · ':' pedidos · ')+(counter?'Balcão da loja':'Destinos fictícios'),driver?select('driver','Seu perfil de entrega',options,ui.driver):'')+
    paged(orders,rows=>`<div class="tickets">${rows.map(o=>{
      const st=phase(o);
      const controls=counter?(st===3?step(4,'Chamar para retirada'):step(6,'Confirmar retirada')):
        `<div class="destination">${glyph('route',18)} ${o.address}</div>`+
        (owner&&st===3?select('route','Atribuição',[[-1,'Sem entregador'],...options],s.drivers.indexOf(o.driver))+act('data-assign','Salvar atribuição'):
        o.driver?`<p>${o.driver}</p>`:'')+
        (st===3&&(!owner||o.driver)?step(5,'Iniciar entrega'):st===5?step(6,'Confirmar entrega'):'');
      return ticket(o,controls);
    }).join('')}</div>`,'dispatchPage');
}

const editButton=(kind,id,text='Editar',cls='')=>act(`data-edit="${kind}" data-key="${id}"`,text,cls);
const badge=on=>`<span class="tag stage${on?3:7}">${on?'Ativo':'Pausado'}</span>`;
function catalog(s){
  const group=ui.catalog==='groups',extra=ui.catalog==='extras';
  const filtered=s.products.filter(p=>ui.group==='all'||p.category===ui.group);
  const rows=ui.item==='all'?filtered:filtered.filter(p=>p.id===ui.item);
  const head=header('Cardápio',s.products.length+' produtos · '+s.groups.length+' categorias · '+Object.keys(s.extras).length+' adicionais',
    !group&&!extra?editButton('new','','Novo produto','hot'):'')+
    tabs('catalog',[['products','Produtos'],['groups','Categorias'],['extras','Adicionais']]);
  if(group)return head+`<div class="tickets">${[...s.groups,...groups.filter(g=>!s.groups.some(x=>x[0]===g[0])).map(g=>[g[0],g[1][0],g[2]])].map(([key,name,icon,on])=>
    groupCard(glyph(icon),name,s.products.filter(p=>p.category===key).length+' produtos',on,'group',key)).join('')}</div>`;
  if(extra)return head+`<div class="tickets">${Object.entries(pantry).map(([key,def])=>{
    const e=s.extras[key];
    return groupCard(glyph('burger'),def.name,money((e||def).price),e?e.active!==false:undefined,'extra',key);
  }).join('')}</div>`;
  return head+'<div class="filters-row">'+select('group','Categoria',[['all','Todas'],...s.groups],ui.group)+
    select('item','Produto',[['all','Todos'],...filtered.map(p=>[p.id,p.name])],ui.item)+'</div>'+
    paged(rows,list=>`<div class="catalogue">${list.map(p=>`<article class="panel">
      ${pic(p)}<div><h3>${p.name}</h3><p>${s.groups.find(g=>g[0]===p.category)[1]} · ${money(p.price)}</p></div>
      <div class="actions">${badge(p.available)}${editButton('product',p.id)}</div>
    </article>`).join('')}</div>`,'menuPage',12);
}
function groupCard(symbol,name,info,on,kind,key){
  return `<article class="panel"><div class="spread">${symbol}${on===undefined?'':badge(on)}</div><h3>${name}</h3><p>${info}</p><div class="actions">${editButton(kind,key,on===undefined?'Cadastrar':'Editar')}</div></article>`;
}
const field=(key,title,value,min,max,step=1)=>`<label class="control">${title}<input required name="${key}" type="number" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
const priceField=(v,min=.01,max=10000)=>field('price','Preço (R$)',(v/100).toFixed(2),min,max,.01);
const check=(name,value,label,on)=>`<label class="tick"><input type="checkbox" name="${name}" value="${value}" ${on?'checked':''}>${label}</label>`;
const activeField=on=>check('active',1,'Disponível na loja',on);
export function editor(kind,key,s){
  if(kind==='settings'){
    const {fee,opens,closes,eta}=s.settings;
    return ['Funcionamento',field('opens','Abertura em Cuiabá (hora)',opens,0,23)+
      field('closes','Fechamento (hora)',closes,1,24)+field('eta','Prazo inicial em minutos',eta,10,120)+
      field('fee','Taxa de entrega (R$)',fee/100,0,1000,.01)];
  }
  if(kind==='team')return ['Escala da equipe',staff.map((name,i)=>select('team',name,shifts.map((t,n)=>[n,t]),s.settings.team[i])).join('')];
  if(kind==='offer')return couponEditor(key,s);
  if(kind==='new')return ['Novo produto',select('base','Escolha uma receita de referência',products.map(p=>[p.id,p.name]),products[0].id),'Personalizar'];
  if(kind==='extra'){
    const e=s.extras[key]||pantry[key];
    return [e.name,priceField(e.price,0,1000)+activeField(e.active!==false)];
  }
  if(kind==='group'){
    const def=groups.find(g=>g[0]===key),i=s.groups.findIndex(g=>g[0]===key),g=s.groups[i];
    return ['Categoria',select('name','Nome',def[1].map(n=>[n,n]),g?.[1])+select('position','Posição nos filtros',Array.from({length:s.groups.length+(g?0:1)},(_,n)=>[n,n+1]),g?i:s.groups.length)+activeField(!g||g[3])];
  }
  if(['create','product'].includes(kind)){
    const p=s.products.find(x=>x.id===key),base=source(p);
    const opts=p.choices||optionsFor(base),parts=p.parts||recipe(base);
    return [kind==='create'?'Cadastrar produto':'Editar produto',
      select('label','Nome da variação',labels.map((_,i)=>[i,productName(base,i)]),kind==='create'?1:p.label||0)+
      select('category','Categoria',s.groups,p.category)+priceField(p.price)+
      select('photo','Fotografia do acervo',products.map(p=>[p.id,p.name]),p.photo||base.id)+
      activeField(p.available)+
      '<details><summary>Ingredientes e composição</summary>'+ingredients(base).map(a=>check('parts',a,a,parts.includes(a))).join('')+'</details>'+
      '<details><summary>Adicionais permitidos</summary>'+Object.entries(s.extras).map(([k,e])=>check('choices',k,e.name,opts.includes(k))).join('')+'</details>'];
  }
}
export function readMenu(kind,key,f,s){
  const d={key,price:Math.round(Number(f.get('price'))*100),active:f.has('active')};
  if(kind==='group')return {...d,name:f.get('name'),position:+f.get('position')};
  if(kind==='extra')return d;
  const parts=f.getAll('parts'),base=source(s.products.find(x=>x.id===key));
  return {...d,label:+f.get('label'),category:f.get('category'),photo:f.get('photo'),choices:f.getAll('choices'),
    parts:JSON.stringify(parts)===JSON.stringify(recipe(base))?null:parts,create:kind==='create'};
}

function offers(s){
  const now=Date.now();
  const available=s.coupons.length<codes.length;
  return header('Promoções','Um cupom por pedido. A loja mostra os cupons aplicáveis.',available?editButton('offer','','Criar promoção','hot'):'')+
    `<div class="tickets">${s.coupons.map(c=>`<article class="panel">
      <div class="spread">${glyph('tag')}${c.end&&c.end<=now?'<span class="tag stage7">Expirado</span>':c.start>now?'<span class="tag">Agendado</span>':badge(c.active!==false)}</div>
      <h3>${c.code}</h3><p>${discountLabel(c)}</p><p>${c.min?'A partir de '+money(c.min):'Sem valor mínimo'}</p>
      <p>${c.end?date(c.start)+' a '+date(c.end-1):'Sem prazo'}</p>
      <div class="actions">${editButton('offer',c.code)}</div></article>`).join('')}</div>`;
}
function couponEditor(key,s){
  const p=s.coupons.find(c=>c.code===key)||{};
  const options=codes.filter(code=>key?code===key:!s.coupons.some(c=>c.code===code));
  const type=['shipping','percent','combo','amount'].find(k=>p[k])||'percent';
  const calendar=(name,label,t)=>{
    const d=new Date(t),v=new Date(t-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
    return `<label class="control">${label}<input type="date" name="${name}" required max="2099-12-31" min="2020-01-01" value="${v}"></label>`;
  };
  return [key?'Editar promoção':'Criar promoção',
    select('code','Código demonstrativo',options.map(c=>[c,c]),key)+
    select('type','Tipo de desconto',[['percent','Percentual (%)'],['amount','Valor (R$)'],['combo','Percentual em combos (%)'],['shipping','Entrega grátis']],type)+
    field('value','Desconto',p.amount?p.amount/100:p.percent||p.combo||10,.01,1000,.01)+
    field('min','Compra mínima sem taxa (R$)',(p.min||0)/100,0,10000,.01)+
    calendar('start','Início',p.start||Date.now())+calendar('end','Último dia',p.end?p.end-1:Date.now()+29*day)+activeField(p.active!==false)];
}
export function promoData(f){
  const d=new Date(f.get('end')+'T00:00:00');
  const k=f.get('type');
  return {code:f.get('code'),active:f.has('active'),min:Math.round(+f.get('min')*100),
    start:new Date(f.get('start')+'T00:00:00').getTime(),end:d.setDate(d.getDate()+1),
    [k]:k==='shipping'?true:k==='amount'?Math.round(+f.get('value')*100):+f.get('value')};
}

function clients(s){
  const name=s.customers[+ui.customer],orders=s.orders.filter(o=>o.customer===name).reverse();
  const sales=orders.filter(o=>phase(o)===6);
  return header('Clientes','40 perfis fictícios · Histórico local',select('customer','Cliente',s.customers.map((n,i)=>[i,n]),ui.customer))+
    metrics([['Pedidos',orders.length,'orders'],['Concluídos',sales.length,'ready'],['Total em compras',money(sum(sales,'total')),'cash'],['Em aberto',orders.filter(o=>phase(o)<6).length,'history']])+
    paged(orders,rows=>`<div class="tickets">${rows.map(o=>ticket(o)).join('')}</div>`,'clientPage');
}
function team(s){
  return header('Equipe','Escala fictícia · A escala não restringe o acesso aos perfis.',editButton('team','','Editar escala','hot'))+
    `<div class="tickets">${staff.map((name,i)=>`<article class="panel"><div class="spread">${glyph(i<2?'counter':i<4?'cook':'rider')}<span class="tag">${shifts[s.settings.team[i]]}</span></div>
    <h3>${name}</h3><p>${i<2?'Atendimento e retiradas':i<4?'Produção e expedição':s.orders.filter(o=>o.driver===name&&phase(o)===6).length+' entregas concluídas'}</p></article>`).join('')}</div>`;
}
function settings(s){
  const {opens,closes,fee,eta}=s.settings;
  return header('Configurações','Brasa Dourada · Hamburgueria')+`<div class="duo">${group('Funcionamento',
    row('Todos os dias',opens+'h às '+closes+'h')+row('Entrega',eta+'–'+(eta+15)+' min')+row('Taxa de entrega',money(fee))+row('Retirada','Grátis')+
    '<p class="note">Horário de Cuiabá. A demonstração aceita pedidos fictícios a qualquer hora.</p>'+editButton('settings','','Editar funcionamento','hot'))}
    ${group('Dados da demonstração',
      row('Produtos',s.products.length)+row('Pedidos de teste',s.orders.filter(o=>!o.seed).length)+row('Cupons',s.coupons.length)+
      '<p class="note">Restaurar substitui as alterações locais e reinicia as abas abertas desta simulação.</p>'+act('data-action="restore"','Restaurar demonstração','danger'))}</div>`;
}
function reports(s,key){
  const days=+ui.days,{sales,total,points,average,ranking}=summary(s,days);
  const gross=sum(sales,'gross'),discount=sum(sales,'discount'),fee=sum(sales,'fee');
  const financial=key==='financeiro';
  const closed=s.orders.filter(o=>phase(o)>=6&&o.history.at(-1).at>=Date.now()-days*day);
  const byMode=mode=>sales.filter(o=>o.mode===mode);
  const lineMode=(name,key)=>row(name+' ('+byMode(key).length+')',money(sum(byMode(key),'total')));
  const head=header(financial?'Financeiro':'Relatórios','Valores simulados · Data de conclusão',periods());
  if(!financial)return head+metrics([['Ticket médio',money(average),'cash'],['Vendas',sales.length,'ready'],['Recusados',closed.filter(o=>phase(o)===7).length,'orders'],['Cancelados',closed.filter(o=>phase(o)===8).length,'history']])+
    `<div class="duo wide">${chart(points)}${group('Por modalidade',lineMode('Entrega','delivery')+lineMode('Retirada','pickup')+row('Pedidos com cupom',sales.filter(o=>o.code).length)+row('Unidades vendidas',ranking.reduce((t,r)=>t+r[1],0)))}</div>
    ${group('Vendas por produto',ranking.map(([id,qty])=>{
      const lines=sales.flatMap(o=>o.lines.filter(l=>l.id===id));
      return row(qty+' × '+lines[0].name,money(lines.reduce((t,l)=>t+l.qty*l.unit,0)));
    }).join('')||empty('Sem vendas neste período.'))}
    <p>Valores dos itens com adicionais, antes dos descontos e sem taxa de entrega.</p>`;
  return head+metrics([['Produtos',money(gross),'burger'],['Entregas',money(fee),'rider'],['Descontos',money(discount),'tag'],['Receita',money(total),'cash']])+
    `<div class="duo wide">${chart(points)}${methods(sales)}</div><h2>Lançamentos por conclusão</h2>`+
    paged(sales.sort((a,b)=>b.history.at(-1).at-a.history.at(-1).at),rows=>`<section class="panel">${rows.map(o=>row('#'+o.number+' · '+date(o.history.at(-1).at)+' · '+o.payment,money(o.total))).join('')}</section>`,'reportPage',12);
}
