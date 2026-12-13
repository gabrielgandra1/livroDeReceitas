// Cardápio do mês + lista de compras, roleta de pratos e filtro "tenho em casa".
// Tudo fica salvo neste navegador (localStorage) e vai junto no backup .json.

// ---------- Tenho em casa (filtro por ingredientes) ----------

const GELADEIRA = (() => {
  const CHAVE = 'geladeira-v1';
  const salvo = JSON.parse(localStorage.getItem(CHAVE) || 'null') || {};
  const g = { termos: salvo.termos || [], modo: salvo.modo || 'todos' };
  const ouvintes = [];
  const cache = new WeakMap();

  // "frango" também acha sobrecoxa, peito...; "carne" acha acém, patinho...
  const SINONIMOS = {
    frango: ['frango', 'sobrecoxa', 'coxa', 'peito de frango', 'asa', 'galinha'],
    carne: ['carne', 'acem', 'patinho', 'alcatra', 'costela', 'musculo', 'picanha', 'fraldinha', 'cupim', 'file mignon', 'contrafile', 'maminha', 'lagarto', 'coxao', 'bife'],
    'carne bovina': ['carne', 'acem', 'patinho', 'alcatra', 'costela', 'musculo', 'picanha', 'fraldinha', 'cupim', 'contrafile', 'maminha'],
    porco: ['porco', 'lombo', 'pernil', 'bacon', 'linguica', 'costelinha', 'panceta', 'barriga', 'paleta suina'],
    peixe: ['peixe', 'tilapia', 'salmao', 'bacalhau', 'pescada', 'merluza', 'atum', 'robalo', 'saint peter', 'sardinha'],
    queijo: ['queijo', 'mucarela', 'mussarela', 'parmesao', 'ricota', 'feta', 'requeijao'],
  };
  const PROT = { frango: 'frango', bovina: 'carne bovina', porco: 'carne de porco', peixe: 'peixe' };

  const ativo = () => g.termos.length > 0;

  // ---------- sugestões: ingredientes que existem nas receitas ----------
  let vocab = null;
  function vocabulario() {
    if (vocab) return vocab;
    const conta = new Map();
    const fontes = [...estado.receitas, ...TEMPEROS.itens];
    for (const r of fontes) {
      const nomes = new Set();
      for (const l of r.lista || r.ingredientes || []) {
        const n = COMPRAS.nomeBase(l);
        if (n) nomes.add(n);
      }
      if (r.tipo === 'tempero') nomes.add(PROT[r.aba]);
      nomes.forEach(n => conta.set(n, (conta.get(n) || 0) + 1));
    }
    // termos amplos que acham vários cortes (ver SINONIMOS)
    Object.keys(SINONIMOS).forEach(k => conta.set(k, Math.max(conta.get(k) || 0, fontes.filter(r => acertosDe(r, [k])).length)));
    vocab = [...conta.entries()].map(([nome, n]) => ({ nome, n, chave: normalizar(nome) })).sort((a, b) => b.n - a.n);
    return vocab;
  }

  function sugestoes(txt) {
    const t = normalizar(txt);
    if (!t) return [];
    const ja = new Set(g.termos.map(normalizar));
    const lista = vocabulario().filter(v => !ja.has(v.chave));
    const comeca = lista.filter(v => v.chave.startsWith(t) || v.chave.includes(' ' + t));
    const contem = lista.filter(v => !comeca.includes(v) && v.chave.includes(t));
    return [...comeca, ...contem].slice(0, 8);
  }

  function mostrarSugestoes(inp) {
    const caixa = inp.closest('.gel-caixa');
    let el = $('.gel-sug', caixa);
    const itens = sugestoes(inp.value);
    if (!itens.length) { el?.remove(); return; }
    if (!el) { el = document.createElement('div'); el.className = 'gel-sug'; caixa.append(el); }
    el.innerHTML = itens.map((v, i) => `<button type="button" class="${i === 0 ? 'ativo' : ''}" data-gel-add="${esc(v.nome)}"><span>${esc(v.nome)}</span><em>${v.n} ${v.n === 1 ? 'receita' : 'receitas'}</em></button>`).join('');
  }

  function texto(obj) {
    if (cache.has(obj)) return cache.get(obj);
    const linhas = obj.lista || obj.ingredientes || [];
    const extra = obj.tipo === 'tempero' ? PROT[obj.aba] : '';
    const t = ' ' + COMPRAS.raiz([...linhas, extra].join(' | ')) + ' ';
    cache.set(obj, t);
    return t;
  }

  // Quantos dos ingredientes que tenho a receita usa.
  const acertos = obj => acertosDe(obj, g.termos);
  function acertosDe(obj, termos) {
    const t = texto(obj);
    return termos.filter(termo => {
      const r = COMPRAS.raiz(termo);
      return (SINONIMOS[r] || [r]).some(alt => t.includes(alt));
    }).length;
  }

  function passa(obj) {
    if (!ativo()) return true;
    const n = acertos(obj);
    return g.modo === 'todos' ? n === g.termos.length : n > 0;
  }

  function salvar() {
    localStorage.setItem(CHAVE, JSON.stringify(g));
    renderTodos();
    ouvintes.forEach(f => f());
  }

  function adicionar(txt) {
    const novos = txt.split(/[,;\n]/).map(s => s.trim().toLowerCase()).filter(Boolean);
    let mudou = false;
    novos.forEach(n => { if (!g.termos.includes(n)) { g.termos.push(n); mudou = true; } });
    if (mudou) salvar();
  }

  function html() {
    return `
      <div class="gel-caixa">
        ${g.termos.map(t => `<button type="button" class="gel-chip" data-gel-tirar="${esc(t)}">${esc(t)} <span>×</span></button>`).join('')}
        <input class="gel-input" type="text" placeholder="${g.termos.length ? '+ ingrediente' : 'Ex.: frango, alho, limão'}" enterkeyhint="done">
      </div>
      ${g.termos.length ? `<div class="gel-opcoes">
        <div class="gel-modo">
          <button type="button" data-gel-modo="todos" class="${g.modo === 'todos' ? 'ativo' : ''}">Usa todos</button>
          <button type="button" data-gel-modo="algum" class="${g.modo === 'algum' ? 'ativo' : ''}">Usa algum</button>
        </div>
        <button type="button" class="gel-limpar" data-gel-limpar>Limpar</button>
      </div>` : ''}`;
  }

  function renderTodos() {
    $$('.geladeira').forEach(el => {
      const focado = el.contains(document.activeElement);
      el.innerHTML = html();
      if (focado) $('.gel-input', el).focus();
    });
  }

  function iniciar() {
    renderTodos();
    document.addEventListener('keydown', e => {
      const inp = e.target.closest?.('.gel-input');
      if (!inp) return;
      const sug = $('.gel-sug', inp.closest('.geladeira'));
      if (sug && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        e.preventDefault();
        const bs = $$('button', sug);
        const i = bs.findIndex(b => b.classList.contains('ativo'));
        const j = (i + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length;
        bs.forEach((b, k) => b.classList.toggle('ativo', k === j));
        return;
      }
      if (e.key === 'Escape' && sug) { sug.remove(); return; }
      if (e.key === 'Enter' || e.key === ',' || e.key === 'Tab') {
        const escolhido = sug && $('button.ativo', sug);
        if (e.key === 'Tab' && !escolhido) return;
        e.preventDefault();
        if (escolhido) adicionar(escolhido.dataset.gelAdd);
        else if (inp.value.trim()) adicionar(inp.value);
      } else if (e.key === 'Backspace' && !inp.value && g.termos.length) {
        g.termos.pop();
        salvar();
      }
    });
    document.addEventListener('input', e => {
      const inp = e.target.closest?.('.gel-input');
      if (inp) mostrarSugestoes(inp);
    });
    // mousedown: escolhe antes de o campo perder o foco
    document.addEventListener('mousedown', e => {
      const b = e.target.closest('[data-gel-add]');
      if (b) { e.preventDefault(); adicionar(b.dataset.gelAdd); }
    });
    document.addEventListener('focusout', e => {
      const inp = e.target.closest?.('.gel-input');
      if (inp) setTimeout(() => {
        const caixa = inp.closest('.gel-caixa');
        if (caixa && !caixa.contains(document.activeElement)) caixa.querySelector('.gel-sug')?.remove();
      }, 150);
    });
    document.addEventListener('click', e => {
      const caixa = e.target.closest('.gel-caixa');
      const tirar = e.target.closest('[data-gel-tirar]');
      if (tirar) { g.termos = g.termos.filter(t => t !== tirar.dataset.gelTirar); salvar(); return; }
      const modo = e.target.closest('[data-gel-modo]');
      if (modo) { g.modo = modo.dataset.gelModo; salvar(); return; }
      if (e.target.closest('[data-gel-limpar]')) { g.termos = []; salvar(); return; }
      if (caixa && e.target === caixa) $('.gel-input', caixa).focus();
    });
  }

  return { iniciar, ativo, passa, acertos, recalcular: () => { vocab = null; }, ouvir: f => ouvintes.push(f), get modo() { return g.modo; }, get termos() { return g.termos; } };
})();

// ---------- pratos de todas as fontes ----------

const PRATOS = (() => {
  const PROT = { frango: 'frango', bovina: 'carne bovina', porco: 'carne de porco', peixe: 'peixe' };

  function daReceita(r) {
    const grupo = r.livro ? `Cap. ${r.livro} · ${catPorId[r.categoria]?.nome || ''}` : 'Minhas receitas';
    return { ref: 'r:' + r.id, tipo: 'receita', obj: r, nome: r.nome, pais: r.pais, regiao: r.regiao, sabor: r.sabor, categoria: r.categoria, refeicao: r.refeicao, tempo: r.tempo, grupo, livro: !!r.livro || undefined, linhas: r.ingredientes || [] };
  }

  function doLivro(t) {
    const aba = TEMPEROS.abaPorId[t.aba];
    const base = { ref: 't:' + t.id, tipo: t.tipo, obj: t, nome: t.nome, pais: t.pais, regiao: t.regiao, grupo: aba.nome };
    if (t.tipo === 'prato') return { ...base, livro: true, sabor: t.sabor, categoria: t.categoria, refeicao: t.refeicao, tempo: t.tempo, linhas: t.lista || [] };
    if (t.tipo === 'tempero') return { ...base, grupo: 'Tempero · ' + aba.nome, linhas: [`1 kg de ${PROT[t.aba]}`, ...(t.lista || [])] };
    return { ...base, linhas: t.lista || [] };
  }

  const todos = () => [...estado.receitas.map(daReceita), ...TEMPEROS.itens.map(doLivro)];

  // Pratos típicos que saíram do Cap. 1 e foram para os capítulos 2 a 10
  const MUDOU = {
    'livro-jerk': 'cap2-frango-jerk', 'livro-larb': 'cap2-larb-de-frango', 'livro-frango-gochujang': 'cap2-frango-frito-com-gochujang',
    'livro-shakshuka': 'cap8-shakshuka-com-za-atar', 'livro-dal': 'cap6-dal-tadka', 'livro-milanesa-napolitana': 'cap2-milanesa-napolitana',
    'livro-chili': 'cap3-chili-com-carne', 'livro-arroz-frito': 'cap6-arroz-frito', 'livro-goulash': 'cap3-goulash', 'livro-falafel': 'cap8-falafel',
    'livro-lomo-saltado': 'cap3-lomo-saltado', 'livro-okonomiyaki': 'cap8-okonomiyaki-de-repolho', 'livro-adobo-porco': 'cap3-adobo-de-porco',
    'livro-ratatouille': 'cap8-ratatouille',
  };
  const atualizarRef = ref => (ref.startsWith('t:') && MUDOU[ref.slice(2)] ? 'r:' + MUDOU[ref.slice(2)] : ref);

  function achar(ref) {
    ref = atualizarRef(ref);
    if (ref.startsWith('r:')) {
      const r = estado.receitas.find(x => x.id === ref.slice(2));
      return r ? daReceita(r) : null;
    }
    const t = TEMPEROS.porId[ref.slice(2)];
    return t ? doLivro(t) : null;
  }

  const rotulo = (p, f) => (p.tipo === 'receita' ? rotuloPorcoes(p.obj, f) : TEMPEROS.rotulo(p.obj, f));

  function foto(p, aoAchar = () => {}) {
    if (p.tipo === 'receita') return p.obj.imagem || null;
    if (p.tipo === 'prato') return FOTOS.foto(p.obj.id, p.obj.wiki, aoAchar)?.url || null;
    return null;
  }

  function miniatura(p) {
    const url = foto(p);
    if (url) return `<img src="${esc(url)}" alt="" loading="lazy">`;
    if (p.tipo === 'tempero' || p.tipo === 'mistura') return `<img class="ilustra" src="img/categorias/${TEMPEROS.abaPorId[p.obj.aba].img}.webp" alt="">`;
    return capaSemFoto({ nome: p.nome, fotoTentada: true });
  }

  function abrir(p) {
    if (p.tipo === 'receita') abrirDetalhe(p.obj.id);
    else TEMPEROS.abrir(p.obj.id);
  }

  // "acém, cebola, páprica, alho"
  function resumo(p, n = 4) {
    return p.linhas.map(l => COMPRAS.ler(l)?.nome).filter(Boolean).filter(s => !/^\d/.test(s))
      .slice(p.tipo === 'tempero' ? 1 : 0).slice(0, n).map(s => s.toLowerCase().split(' ou ')[0]).join(', ');
  }

  // Receita que usa outra ("o ragù do Cap. 3", "20 g da mistura Cajun"): troca a linha
  // pelos ingredientes da outra receita, na proporção certa (e assim por diante, até 3 níveis).
  function parte(linhas, nome) {
    const i = linhas.findIndex(l => l === '## ' + nome);
    if (i < 0) return linhas;
    const fim = linhas.findIndex((l, k) => k > i && l.startsWith('## '));
    return linhas.slice(i + 1, fim < 0 ? undefined : fim);
  }

  function entradas(p, fator, prof = 0) {
    const subs = prof < 3 ? (p.obj.sub || []).filter(s => p.linhas.includes(s.linha)) : [];
    const trocar = new Set(subs.map(s => s.linha));
    const lista = [{ linhas: p.linhas.filter(l => !trocar.has(l)), fator }];
    for (const s of subs) {
      const sp = achar(s.ref);
      if (!sp) { lista[0].linhas.push(s.linha); continue; }
      lista.push(...entradas(s.parte ? { ...sp, linhas: parte(sp.linhas, s.parte) } : sp, fator * s.fator, prof + 1));
    }
    return lista;
  }

  function quanto(s, sp) {
    if (sp.tipo === 'mistura') return `${Math.round(s.fator * 100)} g`;
    if (s.parte) return `só o ${s.parte.toLowerCase()}`;
    if (sp.tipo === 'tempero') return `para ${decimal(s.fator, 2)} kg`;
    return s.fator === 1 ? 'a receita inteira' : `${formatarMedida(s.fator)} da receita`;
  }

  // Bloco no detalhe: "Usa também: Ragù à bolonhesa (a receita inteira)"
  function subHTML(r) {
    const subs = (r.sub || []).filter(s => (r.ingredientes || r.lista || []).includes(s.linha))
      .map(s => ({ s, sp: achar(s.ref) })).filter(x => x.sp);
    if (!subs.length) return '';
    return `<div class="sub-receitas">
      <strong>Usa outra receita do livro</strong>
      ${subs.map(({ s, sp }) => `<button type="button" data-sub-ref="${esc(s.ref)}">📖 ${esc(sp.nome)} <em>${esc(quanto(s, sp))}</em> <span>ver ›</span></button>`).join('')}
      <small>A lista de compras do cardápio já inclui os ingredientes dela.</small>
    </div>`;
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-sub-ref]');
    if (!b) return;
    const sp = achar(b.dataset.subRef);
    if (sp) abrir(sp);
  });

  return { todos, achar, rotulo, miniatura, foto, abrir, resumo, entradas, subHTML };
})();

// ---------- Cardápio do mês ----------

const CARDAPIO = (() => {
  const CHAVE = 'cardapio-v1';
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const mesDeHoje = () => new Date().toISOString().slice(0, 7);

  let dados = ler();

  function ler() {
    try {
      const d = JSON.parse(localStorage.getItem(CHAVE) || 'null');
      if (d && d.meses) return { mes: d.mes || mesDeHoje(), meses: d.meses };
    } catch { /* ignora */ }
    return { mes: mesDeHoje(), meses: {} };
  }

  const plano = () => (dados.meses[dados.mes] ||= { itens: [], marcados: [], extras: [] });

  function salvar() {
    // não guarda mês vazio
    Object.keys(dados.meses).forEach(m => {
      const p = dados.meses[m];
      if (!p.itens.length && !p.extras.length && m !== dados.mes) delete dados.meses[m];
    });
    localStorage.setItem(CHAVE, JSON.stringify(dados));
  }

  function nomeMes(m = dados.mes, curto = false) {
    const [a, n] = m.split('-').map(Number);
    return curto ? `${MESES[n - 1]} ${a}` : `${MESES[n - 1].replace(/^./, c => c.toUpperCase())} de ${a}`;
  }
  const diasNoMes = () => { const [a, n] = dados.mes.split('-').map(Number); return new Date(a, n, 0).getDate(); };
  const diaSemana = d => { const [a, n] = dados.mes.split('-').map(Number); return SEMANA[new Date(a, n - 1, d).getDay()]; };

  function adicionar(ref, fator = 1) {
    const p = PRATOS.achar(ref);
    if (!p) return;
    plano().itens.push({ uid: novoId(), ref, fator, dia: 0 });
    salvar();
    toast(`“${p.nome}” no cardápio de ${nomeMes(dados.mes, true)}`);
    if (!$('#view-cardapio').hidden) render();
  }

  // ---------- tela ----------

  function itensOrdenados() {
    return plano().itens.map((it, i) => ({ it, i, p: PRATOS.achar(it.ref) }))
      .sort((a, b) => (a.it.dia || 99) - (b.it.dia || 99) || a.i - b.i);
  }

  function opcoesDia(dia) {
    let h = `<option value="0">Sem dia</option>`;
    for (let d = 1; d <= diasNoMes(); d++) h += `<option value="${d}" ${d === dia ? 'selected' : ''}>${diaSemana(d)} ${d}</option>`;
    return h;
  }

  function linhaItem({ it, p }) {
    if (!p) {
      return `<div class="cd-item removido" data-uid="${it.uid}">
        <div class="cd-mini"></div><div class="cd-info"><strong>Receita apagada</strong><span>não entra na lista</span></div>
        <button class="btn-x" data-cd-tirar aria-label="Tirar">×</button></div>`;
    }
    return `<div class="cd-item" data-uid="${it.uid}">
      <div class="cd-mini">${PRATOS.miniatura(p)}</div>
      <div class="cd-info">
        <button class="cd-nome" data-cd-abrir>${esc(p.nome)}</button>
        <span>${bandeira(p.pais)} ${esc(p.pais)} · ${esc(p.grupo)}</span>
      </div>
      <div class="cd-qtd">
        <button data-passo="-0.5" ${it.fator <= 0.5 ? 'disabled' : ''} aria-label="Menos">−</button>
        <output>${esc(PRATOS.rotulo(p, it.fator))}</output>
        <button data-passo="0.5" ${it.fator >= 20 ? 'disabled' : ''} aria-label="Mais">+</button>
      </div>
      <select class="cd-dia campo campo-pequeno" aria-label="Dia">${opcoesDia(it.dia)}</select>
      <button class="btn-x" data-cd-tirar aria-label="Tirar do cardápio">×</button>
    </div>`;
  }

  function compras() {
    const entradas = plano().itens.map(it => ({ it, p: PRATOS.achar(it.ref) })).filter(x => x.p)
      .flatMap(({ it, p }) => PRATOS.entradas(p, it.fator));
    return COMPRAS.somar(entradas, plano().extras);
  }

  function renderCompras() {
    const secoes = compras();
    const marcados = new Set(plano().marcados);
    const total = secoes.reduce((s, x) => s + (x.id === 'casa' ? 0 : x.itens.length), 0);
    const falta = secoes.reduce((s, x) => s + (x.id === 'casa' ? 0 : x.itens.filter(i => !marcados.has(i.chave)).length), 0);
    $('#cd-lista-n').textContent = total ? `${falta} de ${total} para comprar` : '';
    $('#cd-compras').innerHTML = secoes.length ? secoes.map(s => `
      <section class="cd-secao ${s.id === 'casa' ? 'casa' : ''}">
        <h4>${esc(s.nome)}</h4>
        <ul>${s.itens.map(i => `
          <li class="${marcados.has(i.chave) ? 'feito' : ''}">
            <label><input type="checkbox" data-cd-marcar="${esc(i.chave)}" ${marcados.has(i.chave) ? 'checked' : ''}>
            <span class="cd-ing">${esc(i.nome)}</span><span class="cd-q">${esc(i.texto)}</span></label>
            ${i.extra ? `<button class="cd-tirar-extra" data-cd-tirar-extra="${esc(i.nome)}" aria-label="Tirar">×</button>` : ''}
          </li>`).join('')}</ul>
      </section>`).join('')
      : '<p class="texto-suave">A lista aparece aqui quando você colocar pratos no cardápio.</p>';
    const vazio = !plano().itens.length && !plano().extras.length;
    ['#cd-copiar', '#cd-pdf-lista'].forEach(s => { $(s).disabled = vazio; });
    $('#cd-pdf').disabled = !plano().itens.length;
  }

  function render() {
    $('#cd-mes-nome').textContent = nomeMes();
    const itens = itensOrdenados();
    const n = itens.filter(x => x.p).length;
    $('#cd-plano-n').textContent = n ? `${n} ${n === 1 ? 'prato' : 'pratos'}` : '';
    $('#cd-itens').innerHTML = itens.length
      ? itens.map(linhaItem).join('')
      : `<div class="cd-vazio">
          <img class="ilustra" src="img/categorias/todas.webp" alt="">
          <p>Nenhum prato em ${nomeMes(dados.mes, true)}.</p>
          <p class="texto-suave">Busque acima, use o <b>🎲 Sortear</b> ou o botão <b>+ Cardápio</b> dentro de qualquer receita ou tempero.</p>
        </div>`;
    renderCompras();
  }

  // ---------- busca para adicionar ----------

  function sugerir(txt) {
    const caixa = $('#cd-sugestoes');
    const termos = normalizar(txt).split(/\s+/).filter(Boolean);
    if (!termos.length) { caixa.hidden = true; return; }
    const achados = PRATOS.todos().filter(p => {
      const alvo = normalizar([p.nome, p.pais, p.grupo, p.linhas.join(' ')].join(' '));
      return termos.every(t => alvo.includes(t));
    });
    // nome que começa com o termo primeiro, depois pratos antes de temperos
    const peso = p => (normalizar(p.nome).startsWith(termos[0]) ? 0 : normalizar(p.nome).includes(termos[0]) ? 1 : 2) * 10
      + ({ receita: 0, prato: 1, tempero: 2, mistura: 3 }[p.tipo]);
    achados.sort((a, b) => peso(a) - peso(b) || a.nome.localeCompare(b.nome, 'pt-BR'));
    caixa.innerHTML = achados.length
      ? achados.slice(0, 12).map(p => `
        <button class="cd-sug" data-cd-add="${esc(p.ref)}">
          <span class="cd-mini">${PRATOS.miniatura(p)}</span>
          <span class="cd-sug-txt"><strong>${esc(p.nome)}</strong><small>${bandeira(p.pais)} ${esc(p.pais)} · ${esc(p.grupo)}</small></span>
          <span class="cd-sug-mais">+</span>
        </button>`).join('') + (achados.length > 12 ? `<div class="cd-sug-info">+${achados.length - 12} resultados, refine a busca</div>` : '')
      : '<div class="cd-sug-info">Nada encontrado.</div>';
    caixa.hidden = false;
  }

  // ---------- copiar e imprimir ----------

  function textoLista() {
    const marcados = new Set(plano().marcados);
    let t = `Lista de compras — ${nomeMes()}\n`;
    compras().forEach(s => {
      const itens = s.itens.filter(i => !marcados.has(i.chave));
      if (!itens.length) return;
      t += `\n${s.nome.toUpperCase()}\n` + itens.map(i => `☐ ${i.nome}${i.texto && i.texto !== 'a gosto' ? ': ' + i.texto : ''}`).join('\n') + '\n';
    });
    return t;
  }

  async function copiar() {
    const t = textoLista();
    try { await navigator.clipboard.writeText(t); toast('Lista copiada'); } catch {
      const ta = Object.assign(document.createElement('textarea'), { value: t });
      document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove();
      toast('Lista copiada');
    }
  }

  function imprimir(html, classe) {
    const el = $('#impressao');
    el.className = 'impressao ' + classe;
    el.innerHTML = html;
    document.body.classList.add('imprimindo');
    const fim = () => { document.body.classList.remove('imprimindo'); window.removeEventListener('afterprint', fim); };
    window.addEventListener('afterprint', fim);
    // espera as fotos/fonte carregarem antes de abrir a impressão
    const imgs = $$('img', el).filter(i => !i.complete);
    Promise.race([
      Promise.all([document.fonts?.ready, ...imgs.map(i => new Promise(r => { i.onload = i.onerror = r; }))]),
      new Promise(r => setTimeout(r, 2500)),
    ]).then(() => window.print());
  }

  const GRUPOS_MENU = [
    ['cafe', 'Café da manhã'], ['petisco', 'Entradas e petiscos'], ['refeicao', 'Pratos principais'],
    ['acompanhamento', 'Acompanhamentos'], ['lanche', 'Lanches'], ['sobremesa', 'Sobremesas'], ['bebida', 'Bebidas'], ['temperos', 'Da despensa da casa'],
  ];

  function pdfCardapio() {
    const itens = itensOrdenados().filter(x => x.p);
    const item = ({ it, p }) => `
      <div class="menu-item">
        <div class="menu-linha-nome"><span class="menu-nome">${esc(p.nome)}</span><span class="menu-pontos"></span><span class="menu-dia">${it.dia ? `${diaSemana(it.dia)} ${it.dia}` : ''}</span></div>
        <div class="menu-desc"><span class="menu-pais">${esc(p.pais)}</span>${PRATOS.resumo(p) ? ' — ' + esc(PRATOS.resumo(p)) : ''}${it.fator !== 1 ? ` · <i>${esc(PRATOS.rotulo(p, it.fator))}</i>` : ''}</div>
      </div>`;
    let secoes = [];
    if (itens.some(x => x.it.dia)) {
      const semanas = {};
      itens.forEach(x => {
        const k = x.it.dia ? Math.ceil(x.it.dia / 7) : 9;
        (semanas[k] ||= []).push(x);
      });
      const nomes = { 1: 'Primeira semana', 2: 'Segunda semana', 3: 'Terceira semana', 4: 'Quarta semana', 5: 'Fim do mês', 9: 'À escolha durante o mês' };
      secoes = Object.keys(semanas).sort((a, b) => a - b).map(k => [nomes[k], semanas[k]]);
    } else {
      const grupo = x => (x.p.tipo === 'tempero' || x.p.tipo === 'mistura' ? 'temperos' : x.p.refeicao || 'refeicao');
      secoes = GRUPOS_MENU.map(([id, nome]) => [nome, itens.filter(x => grupo(x) === id)]).filter(([, l]) => l.length);
    }
    const fotos = itens.map(x => PRATOS.foto(x.p)).filter(Boolean).slice(0, 3);
    const paises = [...new Set(itens.map(x => x.p.pais))];
    imprimir(`
      <div class="menu">
        <div class="menu-moldura">
          <header class="menu-cab">
            <div class="menu-orn">✦</div>
            <div class="menu-casa">Livro de Receitas</div>
            <h1>Cardápio</h1>
            <div class="menu-mes">${esc(nomeMes())}</div>
            <div class="menu-filete"><span></span>❦<span></span></div>
          </header>
          ${fotos.length >= 2 ? `<div class="menu-fotos n${fotos.length}">${fotos.map(u => `<img src="${esc(u)}" alt="">`).join('')}</div>` : ''}
          ${secoes.map(([nome, lista]) => `
            <section class="menu-secao">
              <h2><span>${esc(nome)}</span></h2>
              ${lista.map(item).join('')}
            </section>`).join('')}
          <footer class="menu-rodape">
            <div class="menu-filete"><span></span>✦<span></span></div>
            <p>${itens.length} ${itens.length === 1 ? 'prato' : 'pratos'} · ${paises.length} ${paises.length === 1 ? 'país' : 'países'}</p>
          </footer>
        </div>
      </div>`, 'imp-menu');
  }

  function pdfLista() {
    const marcados = new Set(plano().marcados);
    const secoes = compras().map(s => ({ ...s, itens: s.itens.filter(i => !marcados.has(i.chave)) })).filter(s => s.itens.length);
    const pratos = itensOrdenados().filter(x => x.p);
    imprimir(`
      <div class="lista-imp">
        <header>
          <div class="menu-casa">Livro de Receitas</div>
          <h1>Lista de compras</h1>
          <div class="menu-mes">${esc(nomeMes())}</div>
        </header>
        <div class="lista-imp-colunas">
          ${secoes.map(s => `
            <section>
              <h2>${esc(s.nome)}</h2>
              <ul>${s.itens.map(i => `<li><span class="caixinha"></span><span class="li-nome">${esc(i.nome)}</span><span class="li-q">${i.texto === 'a gosto' ? '' : esc(i.texto)}</span></li>`).join('')}</ul>
            </section>`).join('')}
        </div>
        ${pratos.length ? `<footer><strong>Para:</strong> ${pratos.map(x => esc(x.p.nome) + (x.it.fator !== 1 ? ` (${esc(PRATOS.rotulo(x.p, x.it.fator))})` : '')).join(' · ')}</footer>` : ''}
      </div>`, 'imp-lista');
  }

  // ---------- eventos ----------

  function itemDe(el) {
    const uid = el.closest('[data-uid]')?.dataset.uid;
    return plano().itens.find(i => i.uid === uid);
  }

  function iniciar() {
    $('#cd-mes').addEventListener('click', e => {
      const b = e.target.closest('[data-mes]');
      if (!b) return;
      const [a, m] = dados.mes.split('-').map(Number);
      const d = new Date(a, m - 1 + Number(b.dataset.mes), 1);
      dados.mes = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      salvar();
      render();
    });

    let t;
    const busca = $('#cd-busca');
    busca.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => sugerir(busca.value), 120); });
    busca.addEventListener('focus', () => { if (busca.value) sugerir(busca.value); });
    busca.addEventListener('keydown', e => {
      if (e.key === 'Escape') { $('#cd-sugestoes').hidden = true; busca.blur(); }
      if (e.key === 'Enter') { const b = $('#cd-sugestoes [data-cd-add]'); if (b) b.click(); }
    });
    document.addEventListener('click', e => {
      if (!e.target.closest('.cd-add')) $('#cd-sugestoes').hidden = true;
    });
    $('#cd-sugestoes').addEventListener('click', e => {
      const b = e.target.closest('[data-cd-add]');
      if (!b) return;
      adicionar(b.dataset.cdAdd);
      b.classList.add('adicionado');
      setTimeout(() => b.classList.remove('adicionado'), 700);
    });

    $('#cd-itens').addEventListener('click', e => {
      const it = itemDe(e.target);
      if (!it) return;
      const passo = e.target.closest('[data-passo]');
      if (passo) { it.fator = novoFator(it.fator, passo); salvar(); render(); return; }
      if (e.target.closest('[data-cd-tirar]')) {
        plano().itens = plano().itens.filter(i => i !== it);
        salvar(); render(); return;
      }
      if (e.target.closest('[data-cd-abrir]')) { const p = PRATOS.achar(it.ref); if (p) PRATOS.abrir(p); }
    });
    $('#cd-itens').addEventListener('change', e => {
      if (!e.target.matches('.cd-dia')) return;
      const it = itemDe(e.target);
      it.dia = Number(e.target.value);
      salvar(); render();
    });

    $('#cd-compras').addEventListener('change', e => {
      const k = e.target.dataset.cdMarcar;
      if (!k) return;
      const s = new Set(plano().marcados);
      e.target.checked ? s.add(k) : s.delete(k);
      plano().marcados = [...s];
      salvar(); renderCompras();
    });
    $('#cd-compras').addEventListener('click', e => {
      const b = e.target.closest('[data-cd-tirar-extra]');
      if (!b) return;
      plano().extras = plano().extras.filter(x => x !== b.dataset.cdTirarExtra);
      salvar(); renderCompras();
    });
    $('#cd-extra').addEventListener('submit', e => {
      e.preventDefault();
      const inp = $('input', e.target);
      const v = inp.value.trim();
      if (v && !plano().extras.includes(v)) { plano().extras.push(v); salvar(); renderCompras(); }
      inp.value = '';
    });
    $('#cd-limpar-marcas').addEventListener('click', () => { plano().marcados = []; salvar(); renderCompras(); });
    $('#cd-copiar').addEventListener('click', copiar);
    $('#cd-pdf').addEventListener('click', pdfCardapio);
    $('#cd-pdf-lista').addEventListener('click', pdfLista);

    // "+ Cardápio" em qualquer lugar (detalhe da receita, do tempero, roleta)
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-cardapio]');
      if (!b) return;
      const ref = b.dataset.cardapio;
      let fator = Number(b.dataset.cdFator || 0);
      if (!fator) fator = ref.startsWith('r:') ? Number($('#dlg-detalhe').dataset.fator || 1) : TEMPEROS.fator;
      adicionar(ref, fator);
    });
  }

  return {
    iniciar, render, adicionar,
    exportar: () => dados,
    importar(d) { if (d?.meses) { dados = { mes: dados.mes, meses: { ...dados.meses, ...d.meses } }; salvar(); } },
  };
})();

// ---------- Roleta ----------

const ROLETA = (() => {
  const r = { fonte: '', sabor: '', refeicoes: new Set(), categoria: '', pais: '', tempo: 0, casa: false };
  let girando = false, ultimo = null, sorteado = null;

  function candidatos(ignorar = '') {
    return PRATOS.todos().filter(p => {
      if (p.tipo !== 'receita' && p.tipo !== 'prato') return false;
      if (r.fonte === 'minhas' && p.livro) return false;
      if (r.fonte === 'livro' && !p.livro) return false;
      if (r.sabor && p.sabor !== r.sabor) return false;
      if (r.refeicoes.size && !r.refeicoes.has(p.refeicao)) return false;
      if (r.categoria && p.categoria !== r.categoria) return false;
      if (ignorar !== 'pais' && r.pais && p.pais !== r.pais) return false;
      if (r.tempo && (!p.tempo || p.tempo > r.tempo)) return false;
      if (r.casa && !GELADEIRA.passa(p.obj)) return false;
      return true;
    });
  }

  function renderFiltros() {
    const dlg = $('#dlg-roleta');
    const seg = (nome, valor, opcoes) => opcoes.map(([v, t]) => `<button type="button" data-rl="${nome}" data-v="${v}" class="${String(valor) === String(v) ? 'ativo' : ''}">${t}</button>`).join('');
    $('#rl-fonte', dlg).innerHTML = seg('fonte', r.fonte, [['', 'Tudo'], ['minhas', 'Minhas receitas'], ['livro', 'Do livro']]);
    $('#rl-sabor', dlg).innerHTML = seg('sabor', r.sabor, [['', 'Tanto faz'], ['salgado', '🧂 Salgado'], ['doce', '🍬 Doce']]);
    $('#rl-tempo', dlg).innerHTML = seg('tempo', r.tempo, TEMPOS.map(t => [t.id, t.nome]));
    $('#rl-refeicao', dlg).innerHTML = REFEICOES.map(x => `<button type="button" class="pilula ${r.refeicoes.has(x.id) ? 'ativo' : ''}" data-rl="refeicao" data-v="${x.id}">${esc(x.nome)}</button>`).join('');
    const cats = new Set(PRATOS.todos().filter(p => p.categoria).map(p => p.categoria));
    $('#rl-categoria', dlg).innerHTML = `<option value="">Qualquer tipo de comida</option>` +
      CATEGORIAS.filter(c => cats.has(c.id)).map(c => `<option value="${c.id}" ${r.categoria === c.id ? 'selected' : ''}>${c.icone} ${esc(c.nome)}</option>`).join('');
    const paises = [...new Set(candidatos('pais').map(p => p.pais))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    if (r.pais && !paises.includes(r.pais)) paises.unshift(r.pais);
    $('#rl-pais', dlg).innerHTML = `<option value="">Qualquer país</option>` +
      paises.map(p => `<option value="${esc(p)}" ${r.pais === p ? 'selected' : ''}>${bandeira(p)} ${esc(p)}</option>`).join('');
    $('#rl-casa', dlg).checked = r.casa;
    $('#rl-casa-bloco', dlg).classList.toggle('aberto', r.casa);
    const n = candidatos().length;
    $('#rl-n', dlg).textContent = n ? `${n} ${n === 1 ? 'prato' : 'pratos'} na roleta` : 'Nenhum prato com esses filtros';
    $('#rl-girar', dlg).disabled = !n || girando;
  }

  function cartaoResultado(p) {
    const url = PRATOS.foto(p);
    return `
      <div class="rl-res">
        <div class="rl-res-img">${url ? `<img src="${esc(url)}" alt="">` : capaSemFoto({ nome: p.nome, fotoTentada: true }, true)}</div>
        <div class="rl-res-txt">
          <div class="origem">${bandeira(p.pais)} ${esc(p.pais)}${p.regiao ? ` · ${esc(p.regiao)}` : ''} · ${esc(p.grupo)}</div>
          <h3>${esc(p.nome)}</h3>
          <p class="texto-suave">${esc(PRATOS.resumo(p, 6))}</p>
          <div class="rl-res-acoes">
            <button type="button" class="btn btn-primario" data-rl-ver>Ver receita</button>
            <button type="button" class="btn btn-fantasma" data-cardapio="${esc(p.ref)}" data-cd-fator="1">+ Cardápio</button>
          </div>
        </div>
      </div>`;
  }

  function girar() {
    const lista = candidatos();
    if (!lista.length || girando) return;
    girando = true;
    let pool = lista.length > 1 && ultimo ? lista.filter(p => p.ref !== ultimo) : lista;
    const escolhido = pool[Math.floor(Math.random() * pool.length)];
    const visor = $('#rl-visor');
    $('#rl-resultado').innerHTML = '';
    visor.classList.add('girando');
    $('#rl-girar').disabled = true;
    const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const passos = reduzido ? 1 : 26;
    let i = 0;
    const tick = () => {
      i++;
      const p = i >= passos ? escolhido : lista[Math.floor(Math.random() * lista.length)];
      visor.innerHTML = `<span class="rl-nome">${esc(p.nome)}</span><span class="rl-pais">${bandeira(p.pais)} ${esc(p.pais)}</span>`;
      if (i < passos) setTimeout(tick, 40 + (i / passos) ** 3 * 320);
      else {
        girando = false;
        ultimo = escolhido.ref;
        sorteado = escolhido;
        visor.classList.remove('girando');
        visor.classList.add('parou');
        setTimeout(() => visor.classList.remove('parou'), 600);
        $('#rl-resultado').innerHTML = cartaoResultado(escolhido);
        $('#rl-girar').disabled = false;
        $('#rl-girar').textContent = '🎲 Girar de novo';
      }
    };
    tick();
  }

  function abrir() {
    const dlg = $('#dlg-roleta');
    renderFiltros();
    if (!dlg.open) dlg.showModal();
  }

  function iniciar() {
    $('#btn-roleta').addEventListener('click', abrir);
    const dlg = $('#dlg-roleta');
    dlg.addEventListener('click', e => {
      const b = e.target.closest('[data-rl]');
      if (b) {
        const k = b.dataset.rl, v = b.dataset.v;
        if (k === 'refeicao') r.refeicoes.has(v) ? r.refeicoes.delete(v) : r.refeicoes.add(v);
        else if (k === 'tempo') r.tempo = Number(v);
        else r[k] = v;
        renderFiltros();
        return;
      }
      if (e.target.closest('#rl-girar')) girar();
      if (e.target.closest('[data-rl-ver]') && sorteado) { dlg.close(); PRATOS.abrir(sorteado); }
    });
    dlg.addEventListener('change', e => {
      if (e.target.id === 'rl-categoria') r.categoria = e.target.value;
      if (e.target.id === 'rl-pais') r.pais = e.target.value;
      if (e.target.id === 'rl-casa') r.casa = e.target.checked;
      renderFiltros();
    });
    GELADEIRA.ouvir(() => { if (dlg.open) renderFiltros(); });
  }

  return { iniciar, abrir };
})();
