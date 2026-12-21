# Brasa Dourada Hamburgueria

[Visite o cardápio](https://renanoliveira067.github.io/brasa-dourada/)

Projeto de portfólio de Renan Dias. O cliente pode pesquisar entre 61 itens, salvar favoritos, personalizar lanches e montar a sacola para entrega ou retirada.

## Como funciona

O GitHub Pages publica a pasta `docs/` da branch `main`. O catálogo, os preços em centavos e as opções de adicionais ficam em `docs/catalog.js`. A animação do hambúrguer respeita a preferência de movimento reduzido.

O servidor de pedidos roda no [Sites](https://brasa-dourada.leapingtiger64.chatgpt.site/). Ele valida os itens, recalcula o total e registra o pedido. O histórico do GitHub Pages é vinculado ao navegador. O formulário registra a forma de pagamento escolhida, sem realizar cobranças.

Esta é uma demonstração. Use dados fictícios para testar.

## Execução local

Com Node.js 24, execute na pasta do projeto

```sh
node build.mjs
node local.mjs
```

Abra [localhost na porta 4328](http://127.0.0.1:4328/). A versão local usa um banco SQLite em `.local/`, separado do servidor publicado. Execute a compilação novamente e reinicie o servidor após alterações.

As fontes Barlow Condensed e DM Sans são distribuídas sob a SIL Open Font License. Os textos das licenças ficam em `licencas/`.
