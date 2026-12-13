// Listas fixas usadas nos filtros e no formulário.
// Pode editar à vontade: adicionar categorias, países ou regiões.

const CATEGORIAS = [
  { id: 'massas',      nome: 'Massas',      icone: '🍝' },
  { id: 'paes',        nome: 'Pães',        icone: '🥖' },
  { id: 'bolos',       nome: 'Bolos',       icone: '🎂' },
  { id: 'assados',     nome: 'Assados',     icone: '🍗' },
  { id: 'carnes',      nome: 'Carnes',      icone: '🥩' },
  { id: 'aves',        nome: 'Aves',        icone: '🐔' },
  { id: 'peixes',      nome: 'Peixes e frutos do mar', icone: '🐟' },
  { id: 'sopas',       nome: 'Sopas e caldos', icone: '🍲' },
  { id: 'arroz',       nome: 'Arroz e grãos', icone: '🍚' },
  { id: 'saladas',     nome: 'Saladas',     icone: '🥗' },
  { id: 'vegetariano', nome: 'Vegetariano', icone: '🥦' },
  { id: 'salgados',    nome: 'Salgadinhos', icone: '🥟' },
  { id: 'lanches',     nome: 'Sanduíches',  icone: '🥪' },
  { id: 'tortas',      nome: 'Tortas',      icone: '🥧' },
  { id: 'doces',       nome: 'Doces',       icone: '🍮' },
  { id: 'sobremesas',  nome: 'Sobremesas',  icone: '🍨' },
  { id: 'molhos',      nome: 'Molhos',      icone: '🫙' },
  { id: 'bebidas',     nome: 'Bebidas',     icone: '🍹' },
  { id: 'outros',      nome: 'Outros',      icone: '🍴' },
];

const REFEICOES = [
  { id: 'refeicao',  nome: 'Refeição' },
  { id: 'lanche',    nome: 'Lanche' },
  { id: 'cafe',      nome: 'Café da manhã' },
  { id: 'petisco',   nome: 'Petisco' },
  { id: 'sobremesa', nome: 'Sobremesa' },
  { id: 'bebida',    nome: 'Bebida' },
  { id: 'acompanhamento', nome: 'Acompanhamento' },
];

const SABORES = [
  { id: '',        nome: 'Todos' },
  { id: 'salgado', nome: '🧂 Salgado' },
  { id: 'doce',    nome: '🍬 Doce' },
];

const TEMPOS = [
  { id: 0,   nome: 'Qualquer' },
  { id: 30,  nome: 'Até 30 min' },
  { id: 60,  nome: 'Até 1 h' },
  { id: 120, nome: 'Até 2 h' },
];

// País -> bandeira e sugestões de região (aparecem no formulário).
const PAISES = {
  'Brasil':          { bandeira: '🇧🇷', regioes: ['Norte', 'Nordeste', 'Centro-Oeste', 'Sudeste', 'Sul'] },
  'Portugal':        { bandeira: '🇵🇹', regioes: ['Norte', 'Centro', 'Lisboa', 'Alentejo', 'Algarve', 'Açores', 'Madeira'] },
  'Itália':          { bandeira: '🇮🇹', regioes: ['Norte', 'Centro', 'Sul', 'Sicília', 'Sardenha'] },
  'França':          { bandeira: '🇫🇷', regioes: ['Provença', 'Bretanha', 'Normandia', 'Borgonha', 'Alsácia', 'Paris'] },
  'Espanha':         { bandeira: '🇪🇸', regioes: ['Andaluzia', 'Catalunha', 'País Basco', 'Galícia', 'Valência', 'Madri'] },
  'México':          { bandeira: '🇲🇽', regioes: ['Norte', 'Centro', 'Oaxaca', 'Yucatán', 'Puebla'] },
  'Estados Unidos':  { bandeira: '🇺🇸', regioes: ['Sul', 'Nordeste', 'Meio-Oeste', 'Oeste', 'Texas', 'Louisiana', 'Havaí'] },
  'Argentina':       { bandeira: '🇦🇷', regioes: ['Buenos Aires', 'Patagônia', 'Noroeste', 'Cuyo', 'Litoral'] },
  'Peru':            { bandeira: '🇵🇪', regioes: ['Costa', 'Serra', 'Selva'] },
  'Japão':           { bandeira: '🇯🇵', regioes: ['Kanto', 'Kansai', 'Hokkaido', 'Kyushu', 'Okinawa'] },
  'China':           { bandeira: '🇨🇳', regioes: ['Sichuan', 'Cantão', 'Pequim', 'Xangai', 'Hunan'] },
  'Índia':           { bandeira: '🇮🇳', regioes: ['Norte', 'Sul', 'Leste', 'Oeste'] },
  'Tailândia':       { bandeira: '🇹🇭', regioes: ['Centro', 'Norte', 'Nordeste (Isan)', 'Sul'] },
  'Coreia do Sul':   { bandeira: '🇰🇷', regioes: [] },
  'Vietnã':          { bandeira: '🇻🇳', regioes: ['Norte', 'Centro', 'Sul'] },
  'Líbano':          { bandeira: '🇱🇧', regioes: [] },
  'Turquia':         { bandeira: '🇹🇷', regioes: [] },
  'Grécia':          { bandeira: '🇬🇷', regioes: [] },
  'Marrocos':        { bandeira: '🇲🇦', regioes: [] },
  'Alemanha':        { bandeira: '🇩🇪', regioes: ['Baviera', 'Norte', 'Renânia', 'Berlim'] },
  'Reino Unido':     { bandeira: '🇬🇧', regioes: ['Inglaterra', 'Escócia', 'País de Gales', 'Irlanda do Norte'] },
  'Uruguai':         { bandeira: '🇺🇾', regioes: [] },
  'Chile':           { bandeira: '🇨🇱', regioes: [] },
  'Colômbia':        { bandeira: '🇨🇴', regioes: [] },
  'Venezuela':       { bandeira: '🇻🇪', regioes: [] },
  'Cuba':            { bandeira: '🇨🇺', regioes: [] },
  'Rússia':          { bandeira: '🇷🇺', regioes: [] },
  'Polônia':         { bandeira: '🇵🇱', regioes: [] },
  'Israel':          { bandeira: '🇮🇱', regioes: [] },
  'Etiópia':         { bandeira: '🇪🇹', regioes: [] },
  'Nigéria':         { bandeira: '🇳🇬', regioes: [] },
  'Angola':          { bandeira: '🇦🇴', regioes: [] },
  'Moçambique':      { bandeira: '🇲🇿', regioes: [] },
  'Indonésia':       { bandeira: '🇮🇩', regioes: [] },
  'Filipinas':       { bandeira: '🇵🇭', regioes: [] },
  'África do Sul':   { bandeira: '🇿🇦', regioes: [] },
  'Senegal':         { bandeira: '🇸🇳', regioes: [] },
  'Egito':           { bandeira: '🇪🇬', regioes: [] },
  'Irlanda':         { bandeira: '🇮🇪', regioes: [] },
  'Áustria':         { bandeira: '🇦🇹', regioes: [] },
  'Porto Rico':      { bandeira: '🇵🇷', regioes: [] },
  'Jamaica':         { bandeira: '🇯🇲', regioes: [] },
  'Austrália':       { bandeira: '🇦🇺', regioes: [] },
  'Ucrânia':         { bandeira: '🇺🇦', regioes: [] },
  'Singapura':       { bandeira: '🇸🇬', regioes: [] },
  'África Ocidental': { bandeira: '🌍', regioes: [] },
  'Oriente Médio':   { bandeira: '🌍', regioes: [] },
  'Hungria':         { bandeira: '🇭🇺', regioes: [] },
};

// Receitas de exemplo, carregadas só na primeira vez (banco vazio).
const RECEITAS_EXEMPLO = [
  {
    nome: 'Pão de queijo', categoria: 'paes', refeicao: 'lanche', sabor: 'salgado',
    pais: 'Brasil', regiao: 'Sudeste', tempo: 40, porcoes: 30, dificuldade: 'fácil',
    ingredientes: ['500 g de polvilho azedo', '250 ml de leite', '125 ml de óleo', '2 ovos', '200 g de queijo meia cura ralado', '1 colher (chá) de sal'],
    preparo: ['Ferva o leite com o óleo e o sal.', 'Escalde o polvilho com a mistura quente e mexa bem.', 'Espere amornar, junte os ovos um a um e depois o queijo.', 'Faça bolinhas e asse a 200 °C por 25 a 30 minutos.'],
  },
  {
    nome: 'Moqueca baiana', categoria: 'peixes', refeicao: 'refeicao', sabor: 'salgado',
    pais: 'Brasil', regiao: 'Nordeste', tempo: 50, porcoes: 4, dificuldade: 'média',
    ingredientes: ['1 kg de peixe em postas', '2 tomates', '1 cebola', '1 pimentão', '200 ml de leite de coco', '3 colheres de azeite de dendê', 'Coentro e limão'],
    preparo: ['Tempere o peixe com limão e sal.', 'Monte camadas de cebola, tomate, pimentão e peixe na panela.', 'Regue com leite de coco e dendê.', 'Cozinhe tampado por 20 minutos e finalize com coentro.'],
  },
  {
    nome: 'Brigadeiro', categoria: 'doces', refeicao: 'sobremesa', sabor: 'doce',
    pais: 'Brasil', regiao: 'Sudeste', tempo: 25, porcoes: 25, dificuldade: 'fácil',
    ingredientes: ['1 lata de leite condensado', '1 colher (sopa) de manteiga', '3 colheres (sopa) de cacau', 'Granulado'],
    preparo: ['Leve tudo ao fogo baixo mexendo sempre.', 'Cozinhe até desgrudar do fundo da panela.', 'Deixe esfriar, enrole e passe no granulado.'],
  },
  {
    nome: 'Cuca de banana', categoria: 'bolos', refeicao: 'cafe', sabor: 'doce',
    pais: 'Brasil', regiao: 'Sul', tempo: 60, porcoes: 12, dificuldade: 'fácil',
    ingredientes: ['3 ovos', '1 xícara de açúcar', '1/2 xícara de óleo', '1 xícara de leite', '3 xícaras de farinha', '1 colher de fermento', '5 bananas', 'Farofa: farinha, açúcar, manteiga e canela'],
    preparo: ['Bata ovos, açúcar, óleo e leite.', 'Junte a farinha e o fermento.', 'Despeje na forma, cubra com bananas e a farofa.', 'Asse a 180 °C por 40 minutos.'],
  },
  {
    nome: 'Carbonara', categoria: 'massas', refeicao: 'refeicao', sabor: 'salgado',
    pais: 'Itália', regiao: 'Centro', tempo: 20, porcoes: 2, dificuldade: 'média',
    ingredientes: ['200 g de espaguete', '100 g de guanciale', '3 gemas', '50 g de pecorino', 'Pimenta-do-reino'],
    preparo: ['Cozinhe a massa.', 'Doure o guanciale na própria gordura.', 'Misture gemas e pecorino.', 'Fora do fogo, junte massa, guanciale e creme com um pouco da água do cozimento.'],
  },
  {
    nome: 'Tacos al pastor', categoria: 'lanches', refeicao: 'lanche', sabor: 'salgado',
    pais: 'México', regiao: 'Centro', tempo: 90, porcoes: 6, dificuldade: 'média',
    ingredientes: ['1 kg de lombo suíno', 'Pimentas guajillo', 'Abacaxi', 'Tortilhas de milho', 'Cebola e coentro'],
    preparo: ['Marine a carne com a pasta de pimentas.', 'Grelhe ou asse até dourar.', 'Fatie fino e sirva nas tortilhas com abacaxi, cebola e coentro.'],
  },
  {
    nome: 'Pastel de nata', categoria: 'doces', refeicao: 'lanche', sabor: 'doce',
    pais: 'Portugal', regiao: 'Lisboa', tempo: 75, porcoes: 12, dificuldade: 'difícil',
    ingredientes: ['Massa folhada', '500 ml de leite', '6 gemas', '200 g de açúcar', '40 g de farinha', 'Casca de limão e canela'],
    preparo: ['Forre forminhas com a massa folhada.', 'Faça um creme com leite, farinha, açúcar e gemas.', 'Encha as forminhas e asse em forno bem quente até caramelizar.'],
  },
  {
    nome: 'Ramen shoyu', categoria: 'sopas', refeicao: 'refeicao', sabor: 'salgado',
    pais: 'Japão', regiao: 'Kanto', tempo: 180, porcoes: 4, dificuldade: 'difícil',
    ingredientes: ['Caldo de frango e porco', 'Shoyu', 'Macarrão para ramen', 'Chashu', 'Ovo marinado', 'Cebolinha e nori'],
    preparo: ['Prepare o caldo por algumas horas.', 'Tempere com o tare de shoyu.', 'Cozinhe o macarrão e monte a tigela com as coberturas.'],
  },
];
