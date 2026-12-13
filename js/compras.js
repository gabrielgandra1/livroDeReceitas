// Lista de compras: lê linhas de ingrediente ("4 dentes de alho (20 g)"),
// multiplica pela quantidade escolhida e soma o que é igual.
// Também tem a "raiz" usada no filtro "o que tenho em casa".

const COMPRAS = (() => {
  const NUM = '(\\d+\\s?[¼½¾⅓⅔⅛]|\\d+ \\d+\\/\\d+|\\d+\\/\\d+|[¼½¾⅓⅔⅛]|\\d+(?:,\\d+)?)';
  const RE_QTD = new RegExp('^' + NUM + '(?:\\s*(?:a|-|–|ou)\\s*' + NUM + ')?\\s*');
  const FIM = '(?![a-zà-ÿ])';
  const UNIDADES = [
    ['kg|quilos?', 'g', 1000],
    ['g|gramas?', 'g', 1],
    ['ml', 'ml', 1],
    ['l|litros?', 'ml', 1000],
    ['cs|colher(?:es)? (?:de )?sopa', 'cc', 3], // tudo em colher de chá; volta para cs na hora de mostrar
    ['cc|colher(?:es)? (?:de )?chá', 'cc', 1],
    ['xíc|xícaras?|xic|xicaras?|copos?', 'xíc', 1],
    ['dentes?', 'dente', 1], ['talos?', 'talo', 1], ['folhas?', 'folha', 1], ['latas?', 'lata', 1],
    ['maços?', 'maço', 1], ['pés?', 'pé', 1], ['paus?', 'pau', 1], ['fatias?', 'fatia', 1],
    ['rodelas?', 'rodela', 1], ['filés?', 'filé', 1], ['bifes?', 'bife', 1], ['pitadas?', 'pitada', 1],
    ['ramos?', 'ramo', 1], ['pacotes?', 'pacote', 1], ['cabeças?', 'cabeça', 1], ['potes?', 'pote', 1],
    ['caixas?', 'caixa', 1], ['unidades?', '', 1],
  ].map(([re, unid, mult]) => [new RegExp('^(?:' + re + ')' + FIM + '\\.?\\s*', 'i'), unid, mult]);
  const PLURAL = { dente: 'dentes', talo: 'talos', folha: 'folhas', lata: 'latas', maço: 'maços', pé: 'pés', pau: 'paus', fatia: 'fatias', rodela: 'rodelas', filé: 'filés', bife: 'bifes', pitada: 'pitadas', ramo: 'ramos', pacote: 'pacotes', cabeça: 'cabeças', pote: 'potes', caixa: 'caixas' };
  const PALAVRAS_FIXAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'ou', 'em', 'com', 'sem', 'para', 'a', 'o']);

  function singular(palavra) {
    if (PALAVRAS_FIXAS.has(palavra.toLowerCase()) || palavra.length < 4) return palavra;
    return palavra
      .replace(/ões$/, 'ão').replace(/ães$/, 'ão').replace(/ais$/, 'al').replace(/éis$/, 'el')
      .replace(/eses$/, 'ês').replace(/([rz])es$/, '$1').replace(/ns$/, 'm')
      .replace(/([^sêáíu])s$/, '$1');
  }
  const singularTexto = s => s.split(/(\s+|-)/).map(singular).join('');

  // Texto normalizado e no singular, para comparar "tomates" com "tomate".
  const raiz = s => singularTexto(normalizar(s));

  function limparNome(nome) {
    return nome
      .replace(/\(.*?\)/g, '')
      .replace(/\*/g, '')
      .split(/[,;:]/)[0]
      .replace(/\s+(?:bem\s+)?(?:picad|ralad|fatiad|amassad|cortad|desfiad|cozid|batid|derretid)\w*/gi, '')
      .replace(/\s+em (?:cubos|cubinhos|rodelas|tiras|fatias|pedaços|lâminas)\b.*/i, '')
      .replace(/\s+(?:para (?:fritar|untar|polvilhar|servir|decorar|empanar)|a gosto|por kg|por pessoa|por \d.*|opcional)\b.*/i, '')
      .replace(/^(?:uma?|algumas?|alguns)\s+(?:pitadas?|pouco|fio|punhado|pedaço|gotas?|ramos?|folhas?)\s+(?:de\s+)?/i, '')
      .replace(/^(?:de|da|do)\s+/i, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const lerNum = t => (t ? lerNumero(t) : 0);

  // "2 cs de shoyu" -> { qtd: 2, unid: 'cs', nome: 'shoyu' }; sem número -> qtd 0.
  function ler(linha) {
    let t = (linha || '').trim();
    if (!t || t.startsWith('## ') || t.startsWith('> ')) return null;
    const suco = t.match(new RegExp('^(?:suco|raspas?|casca|caldo) de ((?:' + NUM.slice(1, -1) + ')\\s.*)$', 'i'));
    if (suco) t = suco[1];
    if (/^sem\s/i.test(t)) return null; // "Sem sal"
    // "Sal 10 g", "Açúcar 2 cs para o arroz": quantidade depois do nome
    const depois = t.match(new RegExp('^([^\\d(]+?)\\s+(' + NUM.slice(1, -1) + ')\\s*(g|kg|ml|l|cs|cc)(?![a-zà-ÿ])(.*)$', 'i'));
    if (depois && !RE_QTD.test(t)) t = `${depois[2]} ${depois[3]} de ${depois[1]}${depois[4]}`;
    const m = t.match(RE_QTD);
    if (!m) return { qtd: 0, unid: '', nome: limparNome(t) };
    const qtd = Math.max(lerNum(m[1]), lerNum(m[2]));
    let resto = t.slice(m[0].length), unid = '', mult = 1;
    for (const [re, u, k] of UNIDADES) {
      const um = resto.match(re);
      if (um) { unid = u; mult = k; resto = resto.slice(um[0].length); break; }
    }
    resto = resto.replace(/^de\s+/i, '');
    const nome = limparNome(resto);
    // "2 cs de suco de limão" -> 1 limão
    const fruta = nome.match(/^suco de (limão|limões|laranja|laranjas)$/i);
    const ML = { cc: 5, xíc: 240, ml: 1 };
    if (fruta && ML[unid]) {
      const limao = /^lim/i.test(fruta[1]);
      return { qtd: (qtd * mult * ML[unid]) / (limao ? 30 : 80), unid: '', nome: limao ? 'limão' : 'laranja' };
    }
    return { qtd: qtd * mult, unid, nome };
  }

  // ---------- seções do mercado ----------
  const SECOES = [
    ['temperos', 'Temperos e especiarias', /(?:^|\s)sal(?:$|\s)|sal grosso|pimenta[- ]do[- ]reino|pimenta[- ]da[- ]jamaica|pimenta (?:calabresa|caiena|siria|branca|rosa)|cominho|colorau|paprica|oregano|louro|canela|noz[- ]moscada|curcuma|acafrao|tomilho|alecrim|garam|curry|cravo|za'atar|sumac|semente|erva|anis|cardamomo|em po(?:$|\s)|zimbro|chimichurri|mistura|lemon pepper|sazon|dukkah|ras el hanout|baharat|berbere|five spice|harissa em po/],
    ['mercearia', 'Mercearia', /molho|leite de coco|oleo|azeite|vinagre|shoyu|farinha|acucar|(?:^|\s)mel(?:$|\s)|arroz|feijao|lentilha|grao[- ]de[- ]bico|macarrao|massa|caldo|extrato|amido|fermento|pelado|polpa|pasta|cachaca|vinho|cerveja|fuba|aveia|gochujang|misso|tahine|tahini|mostarda|ketchup|maionese|catchup|alcaparra|azeitona|nori|panko|tortilla|pao|chocolate|cacau|coco ralado|castanha|amendoim|nozes|noz(?:$|\s)|gergelim|uva passa|lata|conserva|agua/],
    ['laticinios', 'Laticínios e ovos', /leite|manteiga|queijo|mucarela|mussarela|parmesao|creme de leite|iogurte|requeijao|(?:^|\s)ovo|nata|ricota|coalhada|gema|clara|cream cheese/],
    ['carnes', 'Carnes e peixes', /frango|sobrecoxa|coxa|peito|asa(?:$|\s)|carne|acem|patinho|alcatra|costela|lombo|pernil|porco|bacon|linguica|peixe|salmao|tilapia|bacalhau|camarao|lula|polvo|file|bife|presunto|calabresa|musculo|picanha|cupim|fraldinha|atum|sardinha|cordeiro|pato|peru|paleta|copa|panceta|salsicha|chorizo|mexilh|marisco/],
    ['hortifruti', 'Hortifruti', /cebola|alho|tomate|pimentao|cenoura|batata|limao|laranja|cheiro[- ]verde|salsinha|salsa|coentro|cebolinha|hortela|manjericao|alface|gengibre|pimenta|abobrinha|berinjela|repolho|couve|espinafre|banana|maca|abacate|mandioca|aipim|chuchu|quiabo|pepino|alho[- ]poro|maracuja|abacaxi|manga|lima|capim|abobora|brocolis|couve[- ]flor|rucula|agriao|cogumelo|champignon|shimeji|vagem|ervilha|milho|beterraba|nabo|rabanete|aipo|salsao|endro|dill|uva|morango|kiwi|mamao|melao|melancia|pera|pessego|ameixa|tamarindo|broto|acelga|chicoria|jilo|maxixe|inhame|cara(?:$|\s)|batata[- ]doce|alcachofra|aspargo|alho[- ]negro|folha/],
  ];
  const ORDEM = ['hortifruti', 'carnes', 'laticinios', 'mercearia', 'temperos'];
  const NOME_SECAO = Object.fromEntries(SECOES.map(([id, nome]) => [id, nome]));

  function secao(chave) {
    for (const [id, , re] of SECOES) if (re.test(chave)) return id;
    return 'mercearia';
  }

  function formatar(unid, v) {
    if (unid === 'g') return v >= 1000 ? `${decimal(v / 1000, 2)} kg` : `${formatarMetrica(v)} g`;
    if (unid === 'ml') return v >= 1000 ? `${decimal(v / 1000, 2)} L` : `${formatarMetrica(v)} ml`;
    if (unid === 'cc') return v >= 3 ? `${formatarMedida(v / 3)} cs` : `${formatarMedida(v)} cc`;
    if (unid === 'xíc') return `${formatarMedida(v)} xíc`;
    const n = Math.ceil(v - 0.05); // na hora de comprar, arredonda para cima
    if (!unid) return String(n);
    return `${n} ${n === 1 ? unid : (PLURAL[unid] || unid + 's')}`;
  }

  const capitalizar = s => s.charAt(0).toUpperCase() + s.slice(1);

  // entradas: [{ linhas: [...], fator }]; extras: textos avulsos.
  function somar(entradas, extras = []) {
    const itens = new Map();   // chave -> { nome, secao, qt: { unid: total } }
    const aGosto = new Map();  // chave -> nome
    for (const { linhas, fator } of entradas) {
      // "1 cenoura e 150 g de nabo" vira duas linhas
      for (const linha of (linhas || []).flatMap(x => (/^[\d½¼¾⅓⅔]/.test(x) ? x.split(/\s+e\s+(?=\d)/) : [x]))) {
        const l = ler(linha);
        if (!l || !l.nome) continue;
        if (!l.qtd) {
          // "Sal e pimenta-do-reino", "Limão e coentro": vira dois itens
          l.nome.split(/\s+e\s+|\s*\/\s*/).forEach(n => {
            const nome = capitalizar(singularTexto(n.trim()));
            if (nome) aGosto.set(raiz(nome), nome);
          });
          continue;
        }
        const nome = capitalizar(singularTexto(l.nome));
        const chave = raiz(nome);
        const it = itens.get(chave) || { chave, nome, secao: secao(chave), qt: {} };
        it.qt[l.unid] = (it.qt[l.unid] || 0) + l.qtd * fator;
        itens.set(chave, it);
      }
    }
    for (const x of extras) {
      const chave = 'extra:' + raiz(x);
      if (!itens.has(chave)) itens.set(chave, { chave, nome: x, secao: 'extras', qt: {}, extra: true });
    }
    const secoes = [];
    for (const id of [...ORDEM, 'extras']) {
      const lista = [...itens.values()].filter(i => i.secao === id)
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
        .map(i => ({ ...i, texto: Object.entries(i.qt).map(([u, v]) => formatar(u, v)).join(' + ') }));
      if (lista.length) secoes.push({ id, nome: id === 'extras' ? 'Outros itens' : NOME_SECAO[id], itens: lista });
    }
    const jaTem = new Set(itens.keys());
    const casa = [...aGosto.entries()].filter(([k]) => !jaTem.has(k)).map(([chave, nome]) => ({ chave: 'casa:' + chave, nome }))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    if (casa.length) secoes.push({ id: 'casa', nome: 'Confira se tem em casa', itens: casa.map(i => ({ ...i, texto: 'a gosto' })) });
    return secoes;
  }

  // "2 cebolas (300 g) picadas" -> "cebola"; "azeite ou óleo" -> "azeite"
  function nomeBase(linha) {
    const l = ler(linha);
    if (!l || !l.nome) return '';
    const n = singularTexto(l.nome.split(/\s+(?:ou|e|com|como|para|bem|já|sem|temperad\w*|deixad\w*)(?:\s+|$)/i)[0]).toLowerCase().trim();
    if (/^(?:o|a|os|as|um|uma|mais|mesmo|metade|resto|restante)\s/.test(n)) return '';
    return n.length >= 3 && n.length <= 28 && !/^\d/.test(n) ? n : '';
  }

  return { ler, somar, raiz, formatar, nomeBase };
})();
