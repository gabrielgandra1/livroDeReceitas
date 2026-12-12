// Seção "Temperos": os 160 temperos por proteína, as misturas secas e o guia.
// O controle "Para X kg" multiplica todas as quantidades.

const TEMPEROS = (() => {
  const ABAS = [
    { id: 'frango', nome: 'Frango', img: 'tp-frango', sal: 12, unidade: 'kg de frango' },
    { id: 'bovina', nome: 'Carne bovina', img: 'tp-bovina', sal: 12, unidade: 'kg de carne' },
    { id: 'porco', nome: 'Porco', img: 'tp-porco', sal: 12, unidade: 'kg de porco' },
    { id: 'peixe', nome: 'Peixe', img: 'tp-peixe', sal: 10, unidade: 'kg de peixe' },
    { id: 'misturas', nome: 'Misturas secas', img: 'tp-misturas' },
    { id: 'guia', nome: 'Guia', img: 'tp-guia' },
  ];
  const MARINADA = { frango: 0, bovina: 1, porco: 1, peixe: 2 };

  const tp = { aba: 'frango', pais: '', busca: '', fator: 1 };
  const porId = {};
  Object.entries(LIVRO.temperos).forEach(([prot, lista]) => lista.forEach(t => { t.prot = prot; porId[t.id] = t; }));
  LIVRO.misturas.forEach((m, i) => { m.id = 'mistura-' + i; porId[m.id] = m; });

  const aba = () => ABAS.find(a => a.id === tp.aba);
  const rotuloQtd = f => (tp.aba === 'misturas' ? `${Math.round(100 * f)} g de mistura` : `Para ${decimal(f, 1)} kg`);

  // "4 dentes de alho (20 g)" -> "alho"; usado nas etiquetas dos cartões
  function nomeCurto(i) {
    return i
      .replace(/\(.*?\)/g, '')
      .replace(/^[\d½¼¾⅓⅔,\s/]+(?:a [\d½¼¾⅓⅔,]+ )?/, '')
      .replace(/^(?:cs|cc|xíc|g|kg|ml|litro|dentes?|talos?|folhas?|latas?|maços?|pés?|paus?|fatias?|rodelas?|colheres?)\b\s*(?:de\s+)?/i, '')
      .replace(/^de\s+/, '')
      .replace(/^(?:da|do) mistura /i, 'mistura ')
      .replace(/\*/g, '')
      .trim()
      .replace(/^./, c => c.toLowerCase());
  }

  function filtrados() {
    const lista = tp.aba === 'misturas' ? LIVRO.misturas : (LIVRO.temperos[tp.aba] || []);
    const termos = normalizar(tp.busca).split(/\s+/).filter(Boolean);
    return lista.filter(t => {
      if (tp.pais && t.pais !== tp.pais) return false;
      if (!termos.length) return true;
      const txt = normalizar([t.nome, t.pais, t.regiao, t.ingredientes || t.receita, t.tecnica, t.uso].join(' '));
      return termos.every(x => txt.includes(x));
    });
  }

  // ---------- renderização ----------

  function renderAbas() {
    $('#tp-abas').innerHTML = ABAS.map(a => {
      const n = a.id === 'misturas' ? LIVRO.misturas.length : a.id === 'guia' ? '' : LIVRO.temperos[a.id].length;
      return `<button class="tp-aba ${tp.aba === a.id ? 'ativo' : ''}" data-aba="${a.id}">
        <img class="ilustra" src="img/categorias/${a.img}.webp" alt="">
        <span>${a.nome}</span>${n ? `<em>${n}</em>` : ''}
      </button>`;
    }).join('');
  }

  function renderBarra() {
    const guia = tp.aba === 'guia';
    $('#tp-barra').hidden = guia;
    if (guia) return;
    const lista = tp.aba === 'misturas' ? LIVRO.misturas : LIVRO.temperos[tp.aba];
    const contagem = {};
    lista.forEach(t => { contagem[t.pais] = (contagem[t.pais] || 0) + 1; });
    const paises = Object.keys(contagem).sort((a, b) => a.localeCompare(b, 'pt-BR'));
    if (tp.pais && !contagem[tp.pais]) tp.pais = '';
    $('#tp-pais').innerHTML = `<option value="">🌎 Todos os países (${lista.length})</option>` +
      paises.map(p => `<option value="${esc(p)}" ${p === tp.pais ? 'selected' : ''}>${bandeira(p)} ${esc(p)} (${contagem[p]})</option>`).join('');
    $('#tp-escala').innerHTML = controleEscalaHTML(tp.fator, rotuloQtd(tp.fator), 'tp');
  }

  function cartaoTempero(t) {
    const itens = t.lista.filter(i => !i.startsWith('## ') && !i.startsWith('> ')).map(nomeCurto).filter(Boolean);
    const mostrar = itens.slice(0, 5);
    return `
      <article class="tp-card" data-tp="${t.id}" tabindex="0">
        <div class="tp-pais">${bandeira(t.pais)} ${esc(t.pais)}${t.regiao ? ` · ${esc(t.regiao)}` : ''}</div>
        <h3>${esc(t.nome)}</h3>
        <ul class="tp-chips">${mostrar.map(i => `<li>${esc(i)}</li>`).join('')}${itens.length > 5 ? `<li class="mais">+${itens.length - 5}</li>` : ''}</ul>
        <div class="tp-rodape">${esc(t.tecnica || t.uso)}</div>
      </article>`;
  }

  function renderGrade() {
    const cont = $('#tp-conteudo');
    if (tp.aba === 'guia') { cont.innerHTML = guiaHTML(); return; }
    const lista = filtrados();
    const texto = tp.aba === 'misturas' ? LIVRO.misturasTexto : LIVRO.temperosTexto[tp.aba];
    cont.innerHTML = `
      <p class="tp-texto">${esc(texto)}</p>
      <div class="tp-contador">${lista.length} ${tp.aba === 'misturas' ? 'misturas' : 'temperos'}</div>
      ${lista.length ? `<div class="tp-grade">${lista.map(cartaoTempero).join('')}</div>` : '<div class="vazio"><p>Nenhum tempero com esse filtro.</p></div>'}`;
  }

  function guiaHTML() {
    const L = LIVRO;
    const tabela = (cab, linhas) => `<div class="tabela-rolagem"><table class="tp-tabela"><thead><tr>${cab.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${linhas.map(l => `<tr>${l.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    return `
      <div class="guia">
        <section class="guia-bloco destaque">
          <h2>Como usar</h2>
          <p>${esc(L.intro.como)}</p>
          <p><strong>Abreviações:</strong> ${esc(L.intro.abrev)}</p>
          <p><strong>Sal:</strong> ${esc(L.intro.sal)}</p>
        </section>
        <section class="guia-bloco">
          <h2>Técnicas base</h2>
          <div class="guia-cards">${L.tecnicas.map(t => `
            <div class="guia-card"><h3>${esc(t.nome)}</h3><p>${esc(t.como)}</p><div class="guia-tempo">⏱ ${esc(t.tempo)}</div></div>`).join('')}
          </div>
        </section>
        <section class="guia-bloco">
          <h2>Tempo de marinada</h2>
          <div class="guia-cards tres">${L.marinada.map((m, i) => {
            const [titulo, ...resto] = m.split(':');
            const img = ['tp-frango', 'tp-bovina', 'tp-peixe'][i];
            return `<div class="guia-card marinada"><img class="ilustra" src="img/categorias/${img}.webp" alt=""><h3>${esc(titulo)}</h3><p>${esc(resto.join(':').trim())}</p></div>`;
          }).join('')}</div>
        </section>
        <section class="guia-bloco">
          <h2>Conversão de colheres para gramas</h2>
          <p class="texto-suave">${esc(L.conversaoTexto)}</p>
          <div class="guia-duas">
            ${tabela(['Ingrediente seco', '1 cc', '1 cs'], L.conversaoSecos)}
            ${tabela(['Ingrediente fresco ou líquido', 'Equivale a'], L.conversaoFrescos)}
          </div>
        </section>
        <section class="guia-bloco">
          <h2>Onde comprar e substituições</h2>
          <p class="texto-suave">${esc(L.ondeTexto)}</p>
          ${tabela(['Ingrediente', 'Onde achar', 'Se não achar, use'], L.onde.map(o => [o.ingrediente, o.onde, o.troca]))}
        </section>
      </div>`;
  }

  function render() {
    renderAbas();
    renderBarra();
    renderGrade();
  }

  // ---------- detalhe ----------

  function salHTML(t, fator) {
    if (t.prot === undefined) return '';
    const txt = normalizar(t.ingredientes);
    if (/sem sal/.test(txt)) return `<p class="tp-sal">🧂 Não leve sal: o shoyu ou o molho de peixe já salgam.</p>`;
    if (/\bsal\b/.test(txt)) return '';
    const base = ABAS.find(a => a.id === t.prot).sal;
    return `<p class="tp-sal">🧂 Sal: <b class="esc">${formatarMetrica(base * fator)} g</b> (a linha não diz a quantidade).</p>`;
  }

  function substituicoesHTML(t) {
    const txt = normalizar(t.ingredientes || t.receita);
    const achados = LIVRO.onde.filter(o => txt.includes(normalizar(o.ingrediente.replace('*', '').split(' ou ')[0])));
    if (!achados.length) return '';
    return `<section class="notas"><h3>Onde achar</h3>${achados.map(o => `<p><strong>${esc(o.ingrediente.replace('*', ''))}:</strong> ${esc(o.onde)}. Se não achar: ${esc(o.troca)}.</p>`).join('')}</section>`;
  }

  function abrir(id) {
    const t = porId[id];
    if (!t) return;
    const ehMistura = id.startsWith('mistura-');
    const a = ehMistura ? ABAS[4] : ABAS.find(x => x.id === t.prot);
    const dlg = $('#dlg-detalhe');
    dlg.innerHTML = `
      <div class="detalhe tp-detalhe">
        <div class="tp-detalhe-topo">
          <img class="ilustra" src="img/categorias/${a.img}.webp" alt="">
          <div>
            <div class="origem">${bandeira(t.pais)} ${esc(t.pais)}${t.regiao ? ` · ${esc(t.regiao)}` : ''} · ${esc(a.nome)}</div>
            <h2>${esc(t.nome)}</h2>
          </div>
          <button class="btn-x" data-fechar aria-label="Fechar">×</button>
        </div>
        <div class="dlg-corpo">
          <div class="cab-ingredientes">
            <h3>${ehMistura ? 'Receita' : 'Ingredientes'}</h3>
            <div id="tp-det-escala"></div>
          </div>
          <div id="tp-det-lista"></div>
          <div id="tp-det-sal"></div>
          <div class="tp-tecnica-box">
            <h3>${ehMistura ? 'Quanto usar' : 'Corte e técnica'}</h3>
            <p>${esc(ehMistura ? t.uso : t.tecnica)}</p>
            ${!ehMistura ? `<p class="texto-suave pequeno">⏲ Marinada — ${esc(LIVRO.marinada[MARINADA[t.prot]])}</p>` : ''}
          </div>
          ${substituicoesHTML(t)}
        </div>
      </div>`;
    dlg.dataset.tp = id;
    atualizarDetalhe();
    if (!dlg.open) dlg.showModal();
  }

  function atualizarDetalhe() {
    const dlg = $('#dlg-detalhe');
    const t = porId[dlg.dataset.tp];
    if (!t || !$('#tp-det-lista', dlg)) return;
    const ehMistura = dlg.dataset.tp.startsWith('mistura-');
    const rot = ehMistura ? `${Math.round(100 * tp.fator)} g de mistura` : `Para ${decimal(tp.fator, 1)} kg`;
    $('#tp-det-escala', dlg).innerHTML = controleEscalaHTML(tp.fator, rot, 'tp-det');
    $('#tp-det-lista', dlg).innerHTML = listaIngredientesHTML(t.lista, tp.fator);
    $('#tp-det-sal', dlg).innerHTML = salHTML(t, tp.fator);
  }

  // ---------- modo da página ----------

  function mostrar(modo) {
    const temperos = modo === 'temperos';
    document.body.classList.toggle('modo-temperos', temperos);
    $('#view-temperos').hidden = !temperos;
    $$('.troca-modo button').forEach(b => b.classList.toggle('ativo', b.dataset.modo === modo));
    if (temperos) render();
    const hash = temperos ? '#temperos' : '';
    if (location.hash !== hash) history.replaceState(null, '', hash || location.pathname + location.search);
    window.scrollTo({ top: 0 });
  }

  function iniciar() {
    $('.troca-modo').addEventListener('click', e => {
      const b = e.target.closest('[data-modo]');
      if (b) mostrar(b.dataset.modo);
    });
    $('#tp-abas').addEventListener('click', e => {
      const b = e.target.closest('[data-aba]');
      if (!b) return;
      tp.aba = b.dataset.aba;
      tp.pais = '';
      render();
    });
    $('#tp-pais').addEventListener('change', e => { tp.pais = e.target.value; renderGrade(); });
    let t;
    $('#tp-busca').addEventListener('input', e => {
      clearTimeout(t);
      t = setTimeout(() => { tp.busca = e.target.value; renderGrade(); }, 150);
    });
    $('#tp-escala').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      tp.fator = novoFator(tp.fator, b);
      $('#tp-escala').innerHTML = controleEscalaHTML(tp.fator, rotuloQtd(tp.fator), 'tp');
    });
    $('#tp-conteudo').addEventListener('click', e => {
      const c = e.target.closest('.tp-card');
      if (c) abrir(c.dataset.tp);
    });
    $('#tp-conteudo').addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.classList.contains('tp-card')) abrir(e.target.dataset.tp);
    });
    $('#dlg-detalhe').addEventListener('click', e => {
      const b = e.target.closest('[data-escala="tp-det"] button');
      if (!b) return;
      tp.fator = novoFator(tp.fator, b);
      atualizarDetalhe();
      renderBarra();
    });
    if (location.hash === '#temperos') mostrar('temperos');
  }

  return { iniciar, mostrar };
})();
