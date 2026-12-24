import {profiles} from '../shared/model.js';

// Navegação e atalhos de cada perfil da simulação.
const sections={
  dashboard:['Dashboard','chart','Vendas e desempenho da loja'],
  pedidos:['Pedidos','orders','Entrada e confirmação de pedidos'],
  cozinha:['Cozinha','cook','Fila da cozinha e tempo de preparo'],
  entregas:['Entregas','rider','Distribuição e saída de pedidos'],
  produtos:['Cardápio','burger','Produtos, categorias e adicionais'],
  ofertas:['Promoções','tag','Ofertas e cupons da loja'],
  clientes:['Clientes','staff','Histórico dos clientes fictícios'],
  equipe:['Equipe','staff','Funções e equipe da hamburgueria'],
  financeiro:['Financeiro','cash','Receitas, taxas e descontos'],
  relatorios:['Relatórios','chart','Histórico e resultados por período'],
  ajustes:['Configurações','settings','Horários e regras da loja'],
  preparo:['Em preparo','cook','Pedidos enviados à cozinha'],
  balcao:['Retiradas','bag','Conferência e retirada no balcão'],
  historico:['Histórico','history','Pedidos concluídos e cancelados'],
  fila:['Fila de preparo','orders','Comandas em ordem de chegada'],
  bancada:['Bancada','cook','Ingredientes, adicionais e preferências'],
  prontos:['Prontos','bell','Saída para o balcão ou entrega'],
  disponiveis:['Disponíveis','box','Pedidos prontos para coleta'],
  atribuidas:['Minhas entregas','route','Coletas e destinos atribuídos'],
  concluidas:['Concluídas','ready','Histórico de entregas']
};
const roles=[
  ['owner','loja','Visão geral','Gestão da loja, equipe, cardápio e finanças.','Explore as áreas da hamburgueria e as opções de gestão.',[
    ['Operação','pedidos','cozinha','entregas'],
    ['Gestão','dashboard','historico','produtos','ofertas','clientes','equipe','financeiro','relatorios','ajustes']
  ]],
  ['counter','atendimento','Atendimento','Recebimento, confirmação e gestão dos pedidos.','Do primeiro pedido até a retirada no balcão.',[
    ['Atendimento','pedidos','preparo','balcao','historico']
  ]],
  ['cook','cozinha','Estação de preparo','Comandas, ingredientes, adicionais e preparo.','Organize a bancada por etapa, da comanda à saída do pedido.',[
    ['Produção','fila','bancada','prontos']
  ]],
  ['rider','entrega','Central de entregas','Coletas disponíveis, entregas atribuídas e destinos fictícios.','Da coleta até o destino, acompanhe cada etapa da entrega fictícia.',[
    ['Distribuição','disponiveis','atribuidas','concluidas']
  ]]
];
export const areas=roles.map(([icon,art,title,description,intro,groups],i)=>({
  name:profiles[i],icon,art,title,description,intro,
  modules:groups.flatMap(([group,...keys])=>keys.map(id=>{
    const [name,symbol,summary]=sections[id];
    return {group,id,name,symbol,summary};
  }))
}));
