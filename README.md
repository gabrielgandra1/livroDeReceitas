# Livro de Receitas

Site de receitas com tema escuro, feito em HTML, CSS e JavaScript puro. Não precisa de instalação nem de servidor: abra o `index.html` no navegador.

## Recursos

- Índice por **tipo de comida** (massas, pães, bolos, assados...) em uma barra de ícones, como no iFood
- Filtro por **país e região** (ex.: Brasil → Nordeste), com contagem de pratos
- Filtro por **sabor** (doce/salgado), **tipo** (refeição, lanche, café da manhã, petisco...) e **tempo de preparo**
- Busca por nome, ingrediente, país ou região
- **Foto do prato**: clique, arraste o arquivo ou cole com Ctrl+V. A foto é reduzida para no máximo 1000 px para economizar espaço
- Favoritos, ordenação, impressão da receita
- Ao criar uma receita com filtros ativos, o formulário já vem preenchido com o país, região e tipo selecionados (ajuda a cadastrar muitos pratos seguidos)
- Rolagem infinita: aguenta milhares de receitas

## Onde ficam os dados

As receitas ficam salvas no **próprio navegador** (IndexedDB). Por isso:

- Use **Backup → Exportar** de vez em quando para não perder nada.
- Para usar em outro computador ou navegador, exporte aqui e importe lá.
- Limpar os dados do navegador apaga as receitas.

## Importar muitas receitas de uma vez

Em **Backup → Importar**, use um arquivo `.json` neste formato:

```json
{
  "receitas": [
    {
      "nome": "Baião de dois",
      "categoria": "arroz",
      "refeicao": "refeicao",
      "sabor": "salgado",
      "pais": "Brasil",
      "regiao": "Nordeste",
      "tempo": 60,
      "porcoes": 6,
      "dificuldade": "fácil",
      "ingredientes": ["2 xícaras de arroz", "2 xícaras de feijão-de-corda", "200 g de queijo coalho"],
      "preparo": ["Cozinhe o feijão.", "Junte o arroz.", "Finalize com o queijo."],
      "notas": "",
      "imagem": "https://exemplo.com/foto.jpg"
    }
  ]
}
```

Só `nome` e `pais` são obrigatórios. Valores aceitos:

- `categoria`: massas, paes, bolos, assados, carnes, aves, peixes, sopas, arroz, saladas, vegetariano, salgados, lanches, tortas, doces, sobremesas, molhos, bebidas, outros
- `refeicao`: refeicao, lanche, cafe, petisco, sobremesa, bebida, acompanhamento
- `sabor`: doce ou salgado

Para adicionar categorias, países ou regiões novas, edite `js/dados.js`.

## Publicar na internet

Por ser um site estático, dá para publicar de graça no GitHub Pages (Settings → Pages → branch). Lembre que as receitas continuam salvas no navegador de quem acessa; para todos verem as mesmas receitas seria preciso um banco de dados online.

## Créditos

Ilustrações das categorias: [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) da Microsoft, licença MIT (versão 3D, via pacote `@lobehub/fluent-emoji-3d`). Para trocar a ilustração de uma categoria, substitua o arquivo correspondente em `img/categorias/` mantendo o nome (ex.: `massas.webp`).

## Conteúdo do livro

O site já vem com o conteúdo do documento "Livro de receitas — temperos e pratos do mundo":

- **Receitas:** as 308 receitas dos capítulos 2 a 10 (`js/receitas-livro.js`) mais as suas. As do livro vêm com o site: favoritar guarda só o favorito; editar guarda uma cópia sua (dá para voltar à versão do livro); "Tirar da lista" esconde a receita, e o Backup traz de volta.
- **Temperos:** o Capítulo 1 inteiro num lugar só, com a aba **Tudo** como padrão: 160 temperos (frango, carne bovina, porco e peixe), 11 de ovos e legumes, 17 misturas secas e o guia (técnicas, marinada, conversões, onde comprar). A busca procura em tudo.
- **Contador de quantidade:** na receita, o − / + muda as porções; nos temperos, muda os kg de proteína. Todas as medidas são recalculadas (ex.: 1,5× o frango = 1,5× cada tempero). Tempo e temperatura não mudam.
- **Fotos:** os pratos do livro buscam sozinhos a foto na Wikipédia (pesquisa pelo nome do prato) na primeira vez que o site abre com internet. O crédito aparece na foto. Nas suas receitas, use sua própria foto.

## Cardápio, lista de compras, roleta e "tenho em casa"

- **Cardápio** (aba no topo): monte o cardápio do mês com pratos, receitas suas e temperos. Cada item tem quantidade (− / +) e dia opcional. Também dá para usar o botão **+ Cardápio** dentro de qualquer receita ou tempero.
- **Lista de compras:** soma tudo do mês e separa por seção do mercado (hortifruti, carnes, laticínios, mercearia, temperos). Unidades iguais se somam (g/kg, ml/L, cs/cc); suco de limão vira número de limões. Marque o que já tem em casa: o item sai do PDF e do texto copiado. Dá para incluir itens avulsos.
- **PDF:** "Cardápio em PDF" gera um menu estilo restaurante; "Lista em PDF" gera a lista para levar ao mercado. Os dois abrem a janela de impressão do navegador; escolha "Salvar como PDF".
- **Onde fica salvo:** no navegador (localStorage), separado por mês. O backup .json leva o cardápio junto. O GitHub Pages só serve arquivos e não guarda dados de quem usa o site.
- **🎲 Sortear:** roleta com filtros (minhas receitas ou do livro, doce ou salgado, tipo, tipo de comida, país, tempo e "só com o que tenho em casa").
- **🧊 Tenho em casa:** digite e escolha um ingrediente da lista de sugestões, tirada das receitas (setas e Enter, ou clique). A lista é a mesma em Receitas, Temperos e na roleta. "Usa todos" mostra o que usa todos eles; "Usa algum" mostra o que usa pelo menos um, com os que mais aproveitam primeiro. Vale para Receitas, Temperos e a roleta. "frango" também acha sobrecoxa e peito; "carne" acha acém, patinho etc.

### Atualizar o livro

Os capítulos vêm do documento do Claude. Para atualizar: exporte cada capítulo em Markdown (Cap1.md … Cap10.md numa pasta) e rode os conversores da pasta `tools/`: `python3 tools/conv.py caps/Cap1.md livro.json && python3 tools/gen.py livro.json js/livro.js` e `python3 tools/conv2.py caps js/receitas-livro.js livro.json`, que geram `js/livro.js` e `js/receitas-livro.js`.
