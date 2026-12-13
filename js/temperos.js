// Aba "Temperos": todo o Capítulo 1 do livro num lugar só.
// Temperos por proteína, pratos típicos, ovos e legumes, misturas secas e o guia.
// O contador multiplica todas as quantidades (kg de proteína, porções ou gramas).

const TEMPEROS = (() => {
  const ABAS = [
    { id: 'tudo', nome: 'Tudo', img: 'marca' },
    { id: 'frango', nome: 'Frango', img: 'tp-frango', sal: 12 },
    { id: 'bovina', nome: 'Carne bovina', img: 'tp-bovina', sal: 12 },
    { id: 'porco', nome: 'Porco', img: 'tp-porco', sal: 12 },
    { id: 'peixe', nome: 'Peixe', img: 'tp-peixe', sal: 10 },
    { id: 'pratos', nome: 'Pratos típicos', img: 'todas' },
    { id: 'ovos', nome: 'Ovos e legumes', img: 'vegetariano' },
    { id: 'misturas', nome: 'Misturas secas', img: 'tp-misturas' },
    { id: 'guia', nome: 'Guia', img: 'tp-guia' },
  ];
  const abaPorId = Object.fromEntries(ABAS.map(a => [a.id, a]));
  const MARINADA = { frango: 0, bovina: 1, porco: 1, peixe: 2 };

  // Lista única com tudo do capítulo
  const ITENS = [];
  Object.entries(LIVRO.temperos).forEach(([prot, lista]) => lista.forEach(t => ITENS.push({ ...t, tipo: 'tempero', aba: prot })));
  LIVRO.pratos.forEach(p => ITENS.push({ ...p, tipo: 'prato', aba: p.grupo, lista: p.ingredientes }));
  LIVRO.misturas.forEach((m, i) => ITENS.push({ ...m, id: 'mistura-' + i, tipo: 'mistura', aba: 'misturas' }));
  ITENS.forEach(t => {
    t.busca = normalizar([t.nome, t.pais, t.regiao, abaPorId[t.aba].nome, (t.lista || []).join(' '), t.tecnica, t.uso].join(' '));
  });
  const porId = Object.fromEntries(ITENS.map(t => [t.id, t]));

  const tp = { aba: 'tudo', pais: '', busca: '', fator: 1 };

  // ---------- textos do contador ----------

  function rotulo(t, f) {
    const tipo = t ? t.aba : tp.aba;
    if (['frango', 'bovina', 'porco', 'peixe'].includes(tipo)) return `Para ${decimal(f, 1)} kg`;
    if (tipo === 'misturas') return `${Math.round(100 * f)} g de mistura`;
    if (tipo === 'pratos') return `${formatarMedida(4 * f)} porções`;
    return f === 1 ? 'Receita normal' : `${formatarMedida(f)}× a receita`;
  }

  // "4 dentes de alho (20 g)" -> "alho"; usado nas etiquetas dos cartões
  function nomeCurto(i) {
    return i
      .replace(/\(.*?\)/g, '')
      .replace(/^[\d½¼¾⅓⅔,\s/]+(?:a [\d½¼¾⅓⅔,]+ )?/, '')
      .replace(/^(?:cs|cc|xíc|g|kg|ml|litro|dentes?|talos?|folhas?|latas?|maços?|pés?|paus?|fatias?|rodelas?|colheres?|filés?|bifes?)\b\s*(?:de\s+)?/i, '')
      .replace(/^de\s+/, '')
      .replace(/^(?:da|do) mistura /i, 'mistura ')
      .replace(/\*/g, '')
      .trim()
      .replace(/^./, c => c.toLowerCase());
  }

  function filtrados() {
    const termos = normalizar(tp.busca).split(/\s+/).filter(Boolean);
    return ITENS.filter(t => {
      if (tp.aba !== 'tudo' && t.aba !== tp.aba) return false;
      if (tp.pais && t.pais !== tp.pais) return false;
      if (!GELADEIRA.passa(t)) return false;
      return termos.every(x => t.busca.includes(x));
    });
  }

  function lista() {
    return tp.aba === 'tudo' ? ITENS : ITENS.filter(t => t.aba === tp.aba);
  }

  // ---------- renderização ----------

  function renderAbas() {
    $('#tp-abas').innerHTML = ABAS.map(a => {
      const n = a.id === 'guia' ? '' : a.id === 'tudo' ? ITENS.length : ITENS.filter(t => t.aba === a.id).length;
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
    const contagem = {};
    lista().forEach(t => { contagem[t.pais] = (contagem[t.pais] || 0) + 1; });
    const paises = Object.keys(contagem).sort((a, b) => a.localeCompare(b, 'pt-BR'));
    if (tp.pais && !contagem[tp.pais]) tp.pais = '';
    $('#tp-pais').innerHTML = `<option value="">🌎 Todos os países (${lista().length})</option>` +
      paises.map(p => `<option value="${esc(p)}" ${p === tp.pais ? 'selected' : ''}>${bandeira(p)} ${esc(p)} (${contagem[p]})</option>`).join('');
    const rot = tp.aba === 'tudo' ? (tp.fator === 1 ? 'Quantidade normal' : `${formatarMedida(tp.fator)}× tudo`) : rotulo(null, tp.fator);
    $('#tp-escala').innerHTML = controleEscalaHTML(tp.fator, rot, 'tp');
  }

  function fotoPrato(t) {
    const f = FOTOS.foto(t.id, t.wiki, fotoChegouPrato);
    return f?.url ? `<img src="${esc(f.url)}" alt="" loading="lazy">` : capaSemFoto({ ...t, fotoTentada: !t.wiki }, false);
  }

  function fotoChegouPrato(id, f) {
    $$(`[data-tp="${id}"] .capa-texto`).forEach(el => {
      if (!f) { el.classList.toggle('carregando', false); return; }
      const img = new Image();
      img.alt = '';
      img.onload = () => el.replaceWith(img);
      img.src = f.url;
    });
  }

  function cartao(t) {
    const itens = (t.lista || []).filter(i => !i.startsWith('## ') && !i.startsWith('> ')).map(nomeCurto).filter(Boolean);
    const mostrar = itens.slice(0, 5);
    const a = abaPorId[t.aba];
    const selo = tp.aba === 'tudo'
      ? `<span class="tp-selo"><img class="ilustra mini" src="img/categorias/${a.img}.webp" alt="">${esc(a.nome)}</span>` : '';
    const rodape = t.tipo === 'prato'
      ? (t.porcoes ? `Serve ${t.porcoes} pessoas · ${t.preparo.length} passos` : `${t.preparo.length === 1 ? 'Preparo rápido' : t.preparo.length + ' passos'}`)
      : (t.tecnica || t.uso);
    return `
      <article class="tp-card ${t.tipo === 'prato' ? 'com-foto' : ''}" data-tp="${t.id}" tabindex="0">
        ${t.tipo === 'prato' ? `<div class="tp-foto">${fotoPrato(t)}</div>` : ''}
        <div class="tp-card-corpo">
          <div class="tp-linha-topo"><span class="tp-pais">${bandeira(t.pais)} ${esc(t.pais)}${t.regiao ? ` · ${esc(t.regiao)}` : ''}</span>${selo}</div>
          <h3>${esc(t.nome)}</h3>
          <ul class="tp-chips">${mostrar.map(i => `<li>${esc(i)}</li>`).join('')}${itens.length > 5 ? `<li class="mais">+${itens.length - 5}</li>` : ''}</ul>
          <div class="tp-rodape ${t.tipo === 'prato' ? 'prato' : ''}">${esc(rodape)}</div>
        </div>
      </article>`;
  }

  const TEXTOS = () => ({
    frango: LIVRO.temperosTexto.frango, bovina: LIVRO.temperosTexto.bovina, porco: LIVRO.temperosTexto.porco,
    peixe: LIVRO.temperosTexto.peixe, misturas: LIVRO.misturasTexto, pratos: LIVRO.pratosTexto, ovos: LIVRO.ovosTexto,
    tudo: 'Todo o Capítulo 1 numa lista só: temperos para frango, carne bovina, porco e peixe (cada um para 1 kg), pratos típicos, ovos e legumes e misturas secas. Use a busca ou escolha um grupo acima.',
  });

  function renderGrade() {
    const cont = $('#tp-conteudo');
    if (tp.aba === 'guia') { cont.innerHTML = guiaHTML(); return; }
    const itens = filtrados();
    if (GELADEIRA.ativo() && GELADEIRA.modo === 'algum') itens.sort((a, b) => GELADEIRA.acertos(b) - GELADEIRA.acertos(a));
    cont.innerHTML = `
      <p class="tp-texto">${esc(TEXTOS()[tp.aba])}</p>
      <div class="tp-contador">${itens.length} ${itens.length === 1 ? 'item' : 'itens'}</div>
      ${itens.length ? `<div class="tp-grade">${itens.map(cartao).join('')}</div>` : '<div class="vazio"><p>Nada encontrado com esse filtro.</p></div>'}`;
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
    if (t.tipo !== 'tempero') return '';
    const txt = normalizar(t.ingredientes);
    if (/sem sal/.test(txt)) return `<p class="tp-sal">🧂 Não leve sal: o shoyu ou o molho de peixe já salgam.</p>`;
    if (/\bsal\b/.test(txt)) return '';
    return `<p class="tp-sal">🧂 Sal: <b class="esc">${formatarMetrica(abaPorId[t.aba].sal * fator)} g</b> (a linha não diz a quantidade).</p>`;
  }

  function substituicoesHTML(t) {
    const txt = normalizar((t.lista || []).join(' '));
    const achados = LIVRO.onde.filter(o => txt.includes(normalizar(o.ingrediente.replace('*', '').split(' ou ')[0])));
    if (!achados.length) return '';
    return `<section class="notas"><h3>Onde achar</h3>${achados.map(o => `<p><strong>${esc(o.ingrediente.replace('*', ''))}:</strong> ${esc(o.onde)}. Se não achar: ${esc(o.troca)}.</p>`).join('')}</section>`;
  }

  function abrir(id) {
    const t = porId[id];
    if (!t) return;
    const a = abaPorId[t.aba];
    const dlg = $('#dlg-detalhe');
    const prato = t.tipo === 'prato';
    const f = prato ? FOTOS.foto(t.id, t.wiki, () => {}) : null;
    const topo = prato
      ? `<div class="detalhe-img${f?.url ? '' : ' sem-imagem'}">
          ${f?.url ? `<img src="${esc(f.url)}" alt="${esc(t.nome)}">` : capaSemFoto({ ...t, fotoTentada: true }, true)}
          ${f?.pagina ? `<a class="credito" href="${esc(f.pagina)}" target="_blank" rel="noopener">Foto: Wikipédia</a>` : ''}
          <button class="btn-x flutuante" data-fechar aria-label="Fechar">×</button>
        </div>
        <div class="tp-detalhe-titulo">
          <div class="origem">${bandeira(t.pais)} ${esc(t.pais)} · ${esc(a.nome)}</div>
          <h2>${esc(t.nome)}</h2>
        </div>`
      : `<div class="tp-detalhe-topo">
          <img class="ilustra" src="img/categorias/${a.img}.webp" alt="">
          <div>
            <div class="origem">${bandeira(t.pais)} ${esc(t.pais)}${t.regiao ? ` · ${esc(t.regiao)}` : ''} · ${esc(a.nome)}</div>
            <h2>${esc(t.nome)}</h2>
          </div>
          <button class="btn-x" data-fechar aria-label="Fechar">×</button>
        </div>`;
    const fim = prato
      ? `<section class="tp-preparo"><h3>Modo de preparo</h3><ol class="preparo">${t.preparo.map(p => `<li>${esc(p)}</li>`).join('')}</ol></section>
         ${t.notas ? `<p class="texto-suave pequeno">${esc(t.notas)}</p>` : ''}`
      : `<div class="tp-tecnica-box">
          <h3>${t.tipo === 'mistura' ? 'Quanto usar' : 'Corte e técnica'}</h3>
          <p>${esc(t.tipo === 'mistura' ? t.uso : t.tecnica)}</p>
          ${t.tipo === 'tempero' ? `<p class="texto-suave pequeno">⏲ Marinada — ${esc(LIVRO.marinada[MARINADA[t.aba]])}</p>` : ''}
        </div>`;
    dlg.innerHTML = `
      <div class="detalhe tp-detalhe">
        ${topo}
        <div class="dlg-corpo">
          <div class="cab-ingredientes">
            <h3>${t.tipo === 'mistura' ? 'Receita' : 'Ingredientes'}</h3>
            <div id="tp-det-escala"></div>
          </div>
          <div id="tp-det-lista"></div>
          <div id="tp-det-sal"></div>
          ${fim}
          ${substituicoesHTML(t)}
        </div>
        <div class="dlg-rodape">
          <span class="espaco"></span>
          <button class="btn btn-primario" data-cardapio="t:${t.id}">📅 + Cardápio</button>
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
    $('#tp-det-escala', dlg).innerHTML = controleEscalaHTML(tp.fator, rotulo(t, tp.fator), 'tp-det');
    $('#tp-det-lista', dlg).innerHTML = listaIngredientesHTML(t.lista, tp.fator);
    $('#tp-det-sal', dlg).innerHTML = salHTML(t, tp.fator);
  }

  // ---------- modo da página ----------

  function mostrar(modo) {
    const temperos = modo === 'temperos', cardapio = modo === 'cardapio';
    document.body.classList.toggle('modo-temperos', temperos || cardapio); // esconde a interface das receitas
    document.body.classList.toggle('modo-cardapio', cardapio);
    $('#view-temperos').hidden = !temperos;
    $('#view-cardapio').hidden = !cardapio;
    $$('.troca-modo button').forEach(b => b.classList.toggle('ativo', b.dataset.modo === modo));
    if (temperos) render();
    if (cardapio) CARDAPIO.render();
    const hash = temperos ? '#temperos' : cardapio ? '#cardapio' : '';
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
      renderBarra();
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
    GELADEIRA.ouvir(() => { if (!$('#view-temperos').hidden && tp.aba !== 'guia') renderGrade(); });
    if (location.hash === '#temperos') mostrar('temperos');
    if (location.hash === '#cardapio') mostrar('cardapio');
  }

  return { iniciar, mostrar, abrir, rotulo, itens: ITENS, porId, abaPorId, get fator() { return tp.fator; } };
})();
