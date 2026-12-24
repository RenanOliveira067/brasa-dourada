export const categories = [
  ['all', 'Todos', 'grid'],
  ['combo', 'Combos', 'combo'],
  ['burger', 'Lanches', 'burger'],
  ['dog', 'Dogs', 'dog'],
  ['side', 'Porções', 'fries'],
  ['mix', 'Combos de porções', 'platter'],
  ['drink', 'Bebidas', 'cup']
];

// Os códigos seguem a sequência do cardápio impresso. O nº 28 tem duas opções.
function item(code, category, name, reais, description) {
  const number = String(code).padStart(2, '0');
  return {id: 'menu-' + number, code: number, category, name, price: reais * 100, description};
}
const sandwiches = [
  item(1, 'burger', 'X-Salada', 24, 'Pão, maionese, alface, tomate, hambúrguer, presunto e muçarela.'),
  item(2, 'burger', 'X-Salada Especial', 28, 'Pão, maionese, alface, tomate, milho, dois hambúrgueres, salsicha, ovo, presunto e muçarela.'),
  item(3, 'burger', 'X-Americano Especial', 26, 'Pão, maionese, alface, tomate, milho, hambúrguer, ovo, salsicha, presunto e muçarela.'),
  item(4, 'burger', 'X-Bacon Especial', 29, 'Pão, maionese, alface, tomate, milho, hambúrguer, ovo, salsicha, bacon, presunto e muçarela.'),
  item(5, 'burger', 'X-Calabresa', 27, 'Pão, maionese, tomate, hambúrguer, calabresa e muçarela.'),
  item(6, 'burger', 'X-Calabresa Especial', 29, 'Pão, maionese, alface, tomate, milho, hambúrguer, calabresa, ovo, batata palha, presunto e muçarela.'),
  item(7, 'burger', 'X-Frango', 27, 'Pão, Catupiry, frango, milho, alface, tomate e muçarela.'),
  item(8, 'burger', 'X-Frango Especial', 30, 'Pão, Catupiry, frango, bacon, alface, tomate, milho, hambúrguer, presunto, muçarela e batata palha.'),
  item(9, 'burger', 'La Chapa Acebolado', 29, 'Pão, maionese, alface, tomate, milho, hambúrguer, bife, cebola-roxa, ovo, presunto e muçarela.'),
  item(10, 'burger', 'La Chapa com Filé Mignon', 35, 'Pão, maionese, ovo, alface, tomate, milho, hambúrguer, filé mignon, cebola-roxa, presunto e muçarela.'),
  item(11, 'burger', 'X-Egg', 25, 'Pão, maionese, alface, tomate, milho, dois ovos, hambúrguer, presunto e muçarela.'),
  item(12, 'burger', 'X-Duplo', 30, 'Pão, maionese, alface, tomate, milho, dois hambúrgueres, dois ovos, duas fatias de presunto e muçarela.'),
  item(13, 'burger', 'X-Tudo com Bife', 38, 'Pão, maionese, alface, tomate, milho, ovo, hambúrguer, bife, salsicha, frango, calabresa, bacon, presunto e muçarela.'),
  item(14, 'burger', 'X-Filé', 33, 'Pão, maionese, tomate, filé e muçarela.'),
  item(15, 'burger', 'X-Tudo com Filé', 48, 'Pão, maionese, alface, tomate, milho, filé, ovo, dois hambúrgueres, salsicha, calabresa, bacon, frango, presunto e muçarela.'),
  item(16, 'burger', 'X-Búrguer', 20, 'Pão, maionese, hambúrguer, presunto e muçarela.'),
  item(17, 'burger', 'X-Bauru', 16, 'Pão, maionese, tomate, presunto e muçarela em dobro.'),
  item(18, 'burger', 'Misto Quente', 15, 'Pão, maionese, presunto e muçarela em dobro.')
];
const dogs = [
  item(19, 'dog', 'Dog Prensado', 19, 'Pão, maionese, milho, molho, duas salsichas, presunto, muçarela e batata palha.'),
  item(20, 'dog', 'Dogão Prensado', 28, 'Pão, maionese, calabresa, bacon em dobro, duas salsichas, ovo, molho, batata palha, alface, presunto e muçarela.'),
  item(21, 'dog', 'Dog com Molho Tradicional', 22, 'Pão, maionese, milho, alface, molho, duas salsichas, presunto, muçarela e batata palha.'),
  item(22, 'dog', 'Dog da Brasa Dourada', 24, 'Pão, requeijão cremoso, milho, alface, molho, duas salsichas, presunto, muçarela e batata palha.'),
  item(23, 'dog', 'Dog com Molho no Prato', 30, 'Molho, milho, requeijão, três salsichas, muçarela em dobro, alface e batata palha.')
];
const portions = [
  item(24, 'side', 'Batata Frita', 25, 'Porção de batatas fritas douradas.'),
  item(25, 'side', 'Frango a Passarinho', 35, 'Porção de frango frito em pedaços.'),
  item(26, 'side', 'Calabresa Acebolada', 38, 'Calabresa em rodelas com cebola na chapa.'),
  item(27, 'side', 'Filé de Tilápia', 50, 'Porção de filés de tilápia.'),
  item('28A', 'side', 'Costela de Pacu com Lombo', 55, 'Porção de costela de pacu com lombo.'),
  item('28B', 'side', 'Costela de Pacu · 500 g', 58, 'Porção de 500 g de costela de pacu.'),
  item(29, 'side', 'Filé Acebolado para 2', 80, 'Filé com cebola e batata frita. Serve duas pessoas.'),
  item(30, 'side', 'Filé Acebolado para 4', 130, 'Filé com cebola, batata frita, salada e arroz. Serve quatro pessoas.')
];
const platters = [
  item(31, 'mix', 'Batata com Calabresa', 55, 'Batata frita e calabresa em rodelas.'),
  item(32, 'mix', 'Frango com Fritas', 56, 'Frango a passarinho com batata frita.'),
  item(33, 'mix', 'Frango com Calabresa', 58, 'Frango a passarinho e calabresa.'),
  item(34, 'mix', 'Tilápia com Fritas', 57, 'Filé de tilápia e batata frita.'),
  item(35, 'mix', 'Tilápia com Calabresa', 58, 'Filé de tilápia com calabresa.'),
  item(36, 'mix', 'Tilápia com Frango', 60, 'Filé de tilápia e frango a passarinho.'),
  item(37, 'mix', 'Tilápia com Pacu', 67, 'Filé de tilápia e pacu.'),
  item(38, 'mix', 'Fritas com Bacon e Muçarela', 52, 'Batata frita coberta com bacon e muçarela.'),
  item(39, 'mix', 'Fritas com Bacon e Cheddar', 50, 'Batata frita coberta com bacon e cheddar.'),
  item(40, 'mix', 'Frango com Fritas e Bacon', 62, 'Frango a passarinho com batata frita, bacon e cheddar.')
];

function offer(id, name, reais, sandwiches, fries, beverage, servings) {
  const contents = [sandwiches, '1 batata frita ' + fries, beverage];
  return {
    id, name, price: reais * 100, category: 'combo', servings, contents,
    description: contents.join(' + ') + ' + surpresinha.'
  };
}
const offers = [
  offer('x-salada', 'Combo X-Salada', 35, '1 X-Salada', 'pequena', '1 Coca-Cola de 365 ml', 1),
  offer('felicidade', 'Combo da Felicidade', 45, '1 X-Salada Especial com bacon e cheddar', 'pequena', '1 Coca-Cola de 350 ml', 1),
  offer('dog-solo', 'Combo de Dog', 30, '1 dog prensado', 'pequena', '1 Coca-Cola de 365 ml', 1),
  offer('dog-duplo', 'Combo 2 Dogs Prensados', 45, '2 dogs prensados', 'média', '1 refrigerante de 1 L', 2),
  offer('casal-1', 'Combo Casal 1', 65, '2 X-Egg', 'média', '1 refrigerante de 1 L', 2),
  offer('casal-2', 'Combo Casal 2', 58, '2 X-Salada', 'média', '1 refrigerante de 1 L', 2),
  offer('casal-3', 'Combo Casal 3', 78, '2 X-Bacon', 'média', '1 refrigerante de 1 L', 2),
  offer('familia-1', 'Combo Família 1', 78, '3 X-Salada', 'média', '1 Funada de 1,5 L', 3),
  offer('familia-2', 'Combo Família 2', 110, '4 X-Americanos', 'grande', '1 Funada de 2 L', 4),
  offer('familia-3', 'Combo Família 3', 88, '2 X-Calabresa e 1 X-Bacon', 'média', '1 refrigerante de 1,5 L', 3),
  offer('dog-familia', 'Combo 4 Dogs Prensados', 88, '4 dogs prensados', 'grande', '1 Funada de 2 L', 4)
];



const originals = [
  {id:'classic',name:'Clássico da Brasa Dourada',category:'burger',price:2490,tag:'DA CASA',description:'Carne na brasa, cheddar, alface, tomate e molho da casa no pão de gergelim.'},
  {id:'bacon',name:'Duplo com Bacon',category:'burger',price:2990,tag:'DUPLO',description:'Dois hambúrgueres prensados na chapa, cheddar derretido, bacon crocante e pão brioche.'},
  {id:'crispy',name:'Frango Crocante',category:'burger',price:2690,tag:'FRANGO',description:'Frango empanado crocante, salada de repolho e maionese de limão.'},
  {id:'combo',name:'Combo Chama Dupla',category:'combo',price:3990,tag:'COMBO',description:'Hambúrguer duplo com cheddar e bacon, batata frita individual e refrigerante de cola de 350 ml.'},
  {id:'veggie',name:'Vegetariano da Casa',category:'burger',price:2890,tag:'VEGETARIANO',description:'Portobello grelhado, rúcula, tomate, cebola-roxa e maionese verde.'},
  {id:'fries',name:'Fritas da Casa',category:'side',price:1290,tag:'PORÇÃO',description:'Batatas douradas com casquinha crocante e uma pitada de sal. Porção de 180 g.'},
  {id:'rings',name:'Anéis de Cebola',category:'side',price:1490,tag:'PORÇÃO',description:'Anéis de cebola empanados e dourados, acompanhados de molho da casa.'},
  {id:'cola',name:'Refrigerante de Cola',category:'drink',price:690,tag:'350 ML',description:'Refrigerante de cola gelado para acompanhar seu pedido. Copo de 350 ml.'},
  {id:'shake',name:'Sorvete Batido de Baunilha',category:'drink',price:1690,tag:'400 ML',description:'Sorvete de baunilha batido com leite e finalizado com chantili. Copo de 400 ml.'}
];

export const products = [...offers, ...sandwiches, ...dogs, ...portions, ...platters, ...originals];
export const extras = {
  patty: {name:'Hambúrguer', price:600},
  cheese: {name:'Cheddar', price:350},
  catupiry: {name:'Catupiry', price:400},
  spread: {name:'Requeijão', price:400},
  onion: {name:'Cebola-roxa', price:300},
  bacon: {name:'Bacon', price:500},
  sausage: {name:'Salsicha', price:250},
  steak: {name:'Bife', price:700},
  calabresa: {name:'Calabresa', price:500},
  mozzarella: {name:'Muçarela', price:500},
  corn: {name:'Milho', price:200},
  sticks: {name:'Batata palha', price:350},
  filet: {name:'Filé', price:1000},
  egg: {name:'Ovo', price:200},
  chicken: {name:'Frango', price:500},
  sauce: {name:'Molho da casa', price:200}
};
const menuExtras = Object.keys(extras).filter(key=>key!=='sauce');
export function optionsFor(product) {
  if(product.category==='drink')return [];
  if(product.category==='side'||product.category==='mix')return ['cheese','bacon','mozzarella','sauce'];
  if(product.id==='veggie')return ['cheese','sauce'];
  return product.code||product.contents ? menuExtras : [...menuExtras,'sauce'];
}


export const deliveryFee = 600;
const currency = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
export const money = cents => currency.format(cents/100);
export const getProduct = id => products.find(p=>p.id===id);

export function unitPrice(line,catalog=products,prices=extras){
  return catalog.find(p=>p.id===line.id).price + line.extras.reduce((sum,id)=>sum+prices[id].price,0);
}
export const subtotal = (lines,catalog=products,prices=extras) => lines.reduce((sum,line)=>sum+unitPrice(line,catalog,prices)*line.qty,0);


export const groups=[
  ...categories.slice(1).map(([key,name,icon])=>[key,[name],icon]),
  ['signature',['Autorais','Da casa'],'flame'],['limited',['Edição limitada','Especiais'],'gift'],
  ['light',['Leves','Seleção verde'],'burger']
];
export const labels=['','da Casa','Especial','Supremo','na Brasa','Artesanal'];
export const pantry={...extras,pickles:{name:'Picles',price:300},lettuce:{name:'Alface',price:200},
  tomato:{name:'Tomate',price:200},mayo:{name:'Maionese',price:200},barbecue:{name:'Barbecue',price:300}};
export const source=p=>getProduct(p.id.split('--')[0]);
export const productName=(base,label)=>[base.name,labels[label]].filter(Boolean).join(' ');
export function recipe(base){
  return base.contents||(/^(burger|dog)$/.test(base.category)?
    base.description.replace(/\.$/,'').split(/, | e /):[base.description]);
}
export function ingredients(base){
  return [...new Set([...recipe(base),...Object.values(pantry).map(e=>e.name.toLowerCase())])];
}
export const describe=p=>p.parts?p.parts.join(' · '):p.description;
export const choices=(p,prices)=> (p.choices||optionsFor(source(p))).filter(k=>prices[k]&&prices[k].active!==false);
export const sellable=(s,p)=>p.available&&s.groups.some(g=>g[0]===p.category&&g[3]);
export const defaultGroups=()=>categories.slice(1).map(c=>[...c,true]);

export function discountLabel(p){
  return p.shipping?'Entrega grátis':p.combo?p.combo+'% em combos':p.percent?p.percent+'% nos produtos':money(p.amount)+' de desconto';
}
