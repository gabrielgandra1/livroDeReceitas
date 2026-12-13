// Livro de Receitas — lógica da interface (JavaScript puro, sem dependências).

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

const POR_PAGINA = 48;
const MAX_LADO_IMAGEM = 1000; // px — fotos são redimensionadas para economizar espaço

const estado = {
  receitas: [],
  filtros: {
    busca: '',
    categoria: '',
    sabor: '',
    refeicoes: new Set(),
    pais: '',
    regiao: '',
    tempo: 0,
    favoritos: false,
    comFoto: false,
  },
  ordenar: 'recentes',
  resultado: [],
  exibidas: 0,
  paisesAbertos: new Set(),
  editando: null,
  imagemForm: null,
};

const catPorId = Object.fromEntries(CATEGORIAS.map(c => [c.id, c]));
const refPorId = Object.fromEntries(REFEICOES.map(r => [r.id, r]));

// ---------- utilitários ----------

const normalizar = s => (s || '').toString().normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

const esc = s => (s ?? '').toString().replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ilustra = (id, cls = '') => `<img class="ilustra ${cls}" src="img/categorias/${id}.webp" alt="" loading="lazy">`;

const bandeira = pais => PAISES[pais]?.bandeira || '🌍';

// Capa para prato sem foto: cor derivada do nome + nome do prato (sem ícone).
function capaSemFoto(r, grande = false) {
  let h = 0;
  for (const c of r.nome) h = (h * 31 + c.charCodeAt(0)) % 360;
  const carregando = r.wiki?.length && !r.fotoTentada && !r.semFotoAuto ? ' carregando' : '';
  return `<div class="capa-texto${grande ? ' grande' : ''}${carregando}" style="--h:${h}"><span>${esc(r.nome)}</span></div>`;
}

const novoId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

function formatarTempo(min) {
  if (!min) return '';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} h ${m}` : `${h} h`;
}

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('visivel');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('visivel'), 2600);
}

function textoBusca(r) {
  return normalizar([r.nome, r.pais, r.regiao, catPorId[r.categoria]?.nome, refPorId[r.refeicao]?.nome, r.sabor, ...(r.ingredientes || [])].join(' '));
}

function prepararReceita(r) {
  r._busca = textoBusca(r);
  return r;
}

function limparParaSalvar(r) {
  const { _busca, ...resto } = r;
  return resto;
}

// ---------- filtro ----------

function passa(r, f, ignorar = '') {
  if (ignorar !== 'categoria' && f.categoria && r.categoria !== f.categoria) return false;
  if (ignorar !== 'sabor' && f.sabor && r.sabor !== f.sabor) return false;
  if (ignorar !== 'refeicao' && f.refeicoes.size && !f.refeicoes.has(r.refeicao)) return false;
  if (ignorar !== 'pais') {
    if (f.pais && r.pais !== f.pais) return false;
    if (f.regiao && (r.regiao || '') !== f.regiao) return false;
  }
  if (ignorar !== 'tempo' && f.tempo && (!r.tempo || r.tempo > f.tempo)) return false;
  if (f.favoritos && !r.favorito) return false;
  if (f.comFoto && !r.imagem) return false;
  if (!GELADEIRA.passa(r)) return false;
  if (f.busca) {
    const termos = normalizar(f.busca).split(/\s+/);
    if (!termos.every(t => r._busca.includes(t))) return false;
  }
  return true;
}

const ordenadores = {
  recentes: (a, b) => (b.criado || 0) - (a.criado || 0),
  az: (a, b) => a.nome.localeCompare(b.nome, 'pt-BR'),
  za: (a, b) => b.nome.localeCompare(a.nome, 'pt-BR'),
  tempo: (a, b) => (a.tempo || 9999) - (b.tempo || 9999),
  pais: (a, b) => a.pais.localeCompare(b.pais, 'pt-BR') || (a.regiao || '').localeCompare(b.regiao || '', 'pt-BR') || a.nome.localeCompare(b.nome, 'pt-BR'),
};

function aplicar() {
  const f = estado.filtros;
  estado.resultado = estado.receitas.filter(r => passa(r, f)).sort(ordenadores[estado.ordenar]);
  if (GELADEIRA.ativo() && GELADEIRA.modo === 'algum') estado.resultado.sort((a, b) => GELADEIRA.acertos(b) - GELADEIRA.acertos(a));
  estado.exibidas = 0;
  $('#grade').innerHTML = '';
  renderMais();
  renderContagens();
  renderChipsAtivos();
  const n = estado.resultado.length;
  $('#contador').textContent = `${n} receita${n === 1 ? '' : 's'}`;
  $('#vazio').hidden = n > 0;
  $('#vazio-texto').innerHTML = estado.receitas.length
    ? 'Nenhuma receita encontrada com esses filtros.'
    : 'Nenhuma receita por aqui.';
}

// ---------- renderização ----------

function cartao(r) {
  const cat = catPorId[r.categoria] || catPorId.outros;
  const img = r.imagem
    ? `<img src="${esc(r.imagem)}" alt="" loading="lazy">`
    : capaSemFoto(r);
  return `
    <article class="cartao" data-id="${r.id}" tabindex="0">
      <div class="cartao-img">
        ${img}
        <button class="fav ${r.favorito ? 'ativo' : ''}" data-fav="${r.id}" aria-label="Favoritar">${r.favorito ? '★' : '☆'}</button>
        <span class="selo selo-${r.sabor}">${r.sabor === 'doce' ? 'Doce' : 'Salgado'}</span>
      </div>
      <div class="cartao-corpo">
        <h3>${esc(r.nome)}</h3>
        <div class="origem">${bandeira(r.pais)} ${esc(r.pais)}${r.regiao ? ` · ${esc(r.regiao)}` : ''}</div>
        <div class="meta">
          <span class="com-ilustra">${ilustra(cat.id, 'mini')}<span class="corta">${esc(cat.nome)}</span></span>
          ${r.tempo ? `<span>⏱ ${formatarTempo(r.tempo)}</span>` : ''}
        </div>
      </div>
    </article>`;
}

function renderMais() {
  const fatia = estado.resultado.slice(estado.exibidas, estado.exibidas + POR_PAGINA);
  if (!fatia.length) return;
  $('#grade').insertAdjacentHTML('beforeend', fatia.map(cartao).join(''));
  estado.exibidas += fatia.length;
}

function renderCategorias() {
  const html = [`<button class="cat" data-cat=""><span class="cat-icone">${ilustra('todas')}</span><span>Todas</span><em></em></button>`]
    .concat(CATEGORIAS.map(c => `<button class="cat" data-cat="${c.id}"><span class="cat-icone">${ilustra(c.id)}</span><span>${esc(c.nome)}</span><em></em></button>`));
  $('#categorias').innerHTML = html.join('');
}

function renderFiltrosFixos() {
  $('#f-sabor').innerHTML = SABORES.map(s => `<button data-sabor="${s.id}">${s.nome}</button>`).join('');
  $('#f-refeicao').innerHTML = REFEICOES.map(r => `<button class="pilula" data-ref="${r.id}">${esc(r.nome)} <em></em></button>`).join('');
  $('#f-tempo').innerHTML = TEMPOS.map(t => `<button class="pilula" data-tempo="${t.id}">${t.nome}</button>`).join('');

  const form = $('#form-receita');
  form.categoria.innerHTML = CATEGORIAS.map(c => `<option value="${c.id}">${c.icone} ${esc(c.nome)}</option>`).join('');
  form.refeicao.innerHTML = REFEICOES.map(r => `<option value="${r.id}">${esc(r.nome)}</option>`).join('');
}

// Contagens consideram os outros filtros ativos (como no iFood: o número mostra
// quantos resultados você teria ao clicar).
function renderContagens() {
  const f = estado.filtros;

  const porCat = {};
  let totalCat = 0;
  estado.receitas.forEach(r => {
    if (passa(r, f, 'categoria')) { porCat[r.categoria] = (porCat[r.categoria] || 0) + 1; totalCat++; }
  });
  $$('#categorias .cat').forEach(b => {
    const id = b.dataset.cat;
    const n = id ? (porCat[id] || 0) : totalCat;
    b.querySelector('em').textContent = n || '';
    b.classList.toggle('ativo', f.categoria === id);
    b.classList.toggle('apagado', !!id && !n && f.categoria !== id);
  });

  $$('#f-sabor button').forEach(b => b.classList.toggle('ativo', f.sabor === b.dataset.sabor));
  $$('#f-tempo button').forEach(b => b.classList.toggle('ativo', f.tempo === Number(b.dataset.tempo)));

  const porRef = {};
  estado.receitas.forEach(r => { if (passa(r, f, 'refeicao')) porRef[r.refeicao] = (porRef[r.refeicao] || 0) + 1; });
  $$('#f-refeicao button').forEach(b => {
    b.classList.toggle('ativo', f.refeicoes.has(b.dataset.ref));
    b.querySelector('em').textContent = porRef[b.dataset.ref] || '';
  });

  renderPaises();
}

function renderPaises() {
  const f = estado.filtros;
  const arvore = {}; // pais -> { total, regioes: { nome: n } }
  estado.receitas.forEach(r => {
    if (!passa(r, f, 'pais')) return;
    const p = arvore[r.pais] ||= { total: 0, regioes: {} };
    p.total++;
    if (r.regiao) p.regioes[r.regiao] = (p.regioes[r.regiao] || 0) + 1;
  });
  // Mantém visível o país selecionado mesmo com 0 resultados.
  if (f.pais && !arvore[f.pais]) arvore[f.pais] = { total: 0, regioes: {} };

  const filtroTxt = normalizar($('#busca-pais').value);
  const paises = Object.keys(arvore)
    .filter(p => !filtroTxt || normalizar(p).includes(filtroTxt))
    .sort((a, b) => arvore[b].total - arvore[a].total || a.localeCompare(b, 'pt-BR'));

  const total = Object.values(arvore).reduce((s, p) => s + p.total, 0);
  let html = `<li><button class="item-pais ${!f.pais ? 'ativo' : ''}" data-pais=""><span>🌎 Todos os países</span><em>${total}</em></button></li>`;
  html += paises.map(p => {
    const info = arvore[p];
    const regioes = Object.keys(info.regioes).sort((a, b) => a.localeCompare(b, 'pt-BR'));
    const aberto = estado.paisesAbertos.has(p) || f.pais === p;
    const sub = regioes.length && aberto
      ? `<ul class="regioes">${regioes.map(rg => `<li><button class="item-regiao ${f.pais === p && f.regiao === rg ? 'ativo' : ''}" data-pais="${esc(p)}" data-regiao="${esc(rg)}"><span>${esc(rg)}</span><em>${info.regioes[rg]}</em></button></li>`).join('')}</ul>`
      : '';
    return `<li>
      <div class="linha-pais">
        ${regioes.length ? `<button class="seta ${aberto ? 'aberta' : ''}" data-abrir="${esc(p)}" aria-label="Regiões">▸</button>` : '<span class="seta-vazia"></span>'}
        <button class="item-pais ${f.pais === p && !f.regiao ? 'ativo' : ''}" data-pais="${esc(p)}"><span>${bandeira(p)} ${esc(p)}</span><em>${info.total}</em></button>
      </div>
      ${sub}
    </li>`;
  }).join('');
  $('#f-paises').innerHTML = html;
}

function renderChipsAtivos() {
  const f = estado.filtros;
  const chips = [];
  if (f.busca) chips.push(['busca', `“${f.busca}”`]);
  if (f.categoria) chips.push(['categoria', `${catPorId[f.categoria].icone} ${catPorId[f.categoria].nome}`]);
  if (f.sabor) chips.push(['sabor', f.sabor === 'doce' ? 'Doce' : 'Salgado']);
  f.refeicoes.forEach(r => chips.push([`ref:${r}`, refPorId[r].nome]));
  if (f.pais) chips.push(['pais', `${bandeira(f.pais)} ${f.pais}${f.regiao ? ' · ' + f.regiao : ''}`]);
  if (f.tempo) chips.push(['tempo', `Até ${formatarTempo(f.tempo)}`]);
  if (f.favoritos) chips.push(['favoritos', '★ Favoritos']);
  if (f.comFoto) chips.push(['comFoto', '📷 Com foto']);
  if (GELADEIRA.ativo()) chips.push(['geladeira', `🧊 Tenho: ${GELADEIRA.termos.join(', ')}`]);
  $('#chips-ativos').innerHTML = chips.map(([k, t]) => `<button class="chip" data-tirar="${esc(k)}">${esc(t)} ×</button>`).join('');
}

function atualizarDatalists() {
  const paises = new Set([...Object.keys(PAISES), ...estado.receitas.map(r => r.pais)]);
  $('#lista-paises').innerHTML = [...paises].sort((a, b) => a.localeCompare(b, 'pt-BR')).map(p => `<option value="${esc(p)}">`).join('');
}

function atualizarRegioesForm(pais) {
  const sugeridas = new Set(PAISES[pais]?.regioes || []);
  estado.receitas.forEach(r => { if (r.pais === pais && r.regiao) sugeridas.add(r.regiao); });
  $('#lista-regioes').innerHTML = [...sugeridas].map(r => `<option value="${esc(r)}">`).join('');
}

// ---------- detalhe ----------

function abrirDetalhe(id) {
  const r = estado.receitas.find(x => x.id === id);
  if (!r) return;
  const cat = catPorId[r.categoria] || catPorId.outros;
  const dlg = $('#dlg-detalhe');
  dlg.innerHTML = `
    <div class="detalhe">
      <div class="detalhe-img${r.imagem ? '' : ' sem-imagem'}">
        ${r.imagem ? `<img src="${esc(r.imagem)}" alt="${esc(r.nome)}">` : capaSemFoto(r, true)}
        ${r.imagem && r.credito?.url ? `<a class="credito" href="${esc(r.credito.url)}" target="_blank" rel="noopener">Foto: ${esc(r.credito.fonte)}</a>` : ''}
        <button class="btn-x flutuante" data-fechar aria-label="Fechar">×</button>
      </div>
      <div class="dlg-corpo">
        <div class="detalhe-cab">
          <div>
            <div class="origem">${bandeira(r.pais)} ${esc(r.pais)}${r.regiao ? ` · ${esc(r.regiao)}` : ''}</div>
            <h2>${esc(r.nome)}</h2>
          </div>
          <button class="fav-grande ${r.favorito ? 'ativo' : ''}" data-fav="${r.id}" aria-label="Favoritar">${r.favorito ? '★' : '☆'}</button>
        </div>
        <div class="tags">
          <span class="tag com-ilustra">${ilustra(cat.id, 'mini')} ${esc(cat.nome)}</span>
          <span class="tag">${r.sabor === 'doce' ? '🍬 Doce' : '🧂 Salgado'}</span>
          ${r.refeicao ? `<span class="tag">${esc(refPorId[r.refeicao]?.nome || r.refeicao)}</span>` : ''}
          ${r.tempo ? `<span class="tag">⏱ ${formatarTempo(r.tempo)}</span>` : ''}
          ${r.dificuldade ? `<span class="tag">📊 ${esc(r.dificuldade)}</span>` : ''}
          ${r.livro ? `<span class="tag">📖 ${esc(CAP_NOME[r.livro] || 'Cap. ' + r.livro)}${r.editado ? ' · editada por você' : ''}</span>` : ''}
        </div>
        <div class="detalhe-colunas">
          <section>
            <div class="cab-ingredientes">
              <h3>Ingredientes</h3>
              ${controleEscalaHTML(1, rotuloPorcoes(r, 1), 'receita')}
            </div>
            <div id="lista-ing">${listaIngredientesHTML(r.ingredientes, 1)}</div>
            ${PRATOS.subHTML(r)}
          </section>
          <section>
            <h3>Modo de preparo</h3>
            ${r.preparo?.length ? `<ol class="preparo">${r.preparo.map(p => `<li>${esc(p)}</li>`).join('')}</ol>` : '<p class="texto-suave">—</p>'}
          </section>
        </div>
        ${r.notas ? `<section class="notas"><h3>Dicas</h3><p>${esc(r.notas).replace(/\n/g, '<br>')}</p></section>` : ''}
      </div>
      <div class="dlg-rodape">
        <button class="btn btn-fantasma" onclick="window.print()">🖨 Imprimir</button>
        <span class="espaco"></span>
        <button class="btn btn-fantasma" data-cardapio="r:${r.id}">📅 + Cardápio</button>
        <button class="btn btn-primario" data-editar="${r.id}">✎ Editar</button>
      </div>
    </div>`;
  dlg.dataset.receita = r.id;
  dlg.dataset.fator = 1;
  if (!dlg.open) dlg.showModal();
}

function rotuloPorcoes(r, fator) {
  if (r.rendimento) return `${formatarMedida(r.rendimento.n * fator)} ${r.rendimento.unidade}`;
  if (r.porcoes) {
    const n = r.porcoes * fator;
    return `${formatarMedida(n)} ${n === 1 ? 'porção' : 'porções'}`;
  }
  return fator === 1 ? 'Receita normal' : `${formatarMedida(fator)}× a receita`;
}

function mudarEscalaReceita(botao) {
  const dlg = $('#dlg-detalhe');
  const r = estado.receitas.find(x => x.id === dlg.dataset.receita);
  if (!r) return;
  const fator = novoFator(Number(dlg.dataset.fator), botao);
  dlg.dataset.fator = fator;
  $('[data-escala="receita"]', dlg).outerHTML = controleEscalaHTML(fator, rotuloPorcoes(r, fator), 'receita');
  $('#lista-ing', dlg).innerHTML = listaIngredientesHTML(r.ingredientes, fator);
}

// ---------- formulário ----------

function abrirForm(r = null) {
  const form = $('#form-receita');
  form.reset();
  estado.editando = r;
  $('#form-titulo').textContent = r ? 'Editar receita' : 'Nova receita';
  $('#btn-excluir').hidden = !r;
  $('#btn-excluir').textContent = r?.livro ? 'Tirar da lista' : 'Excluir';
  $('#btn-desfazer').hidden = !r?.editado;

  if (r) {
    form.nome.value = r.nome;
    form.categoria.value = r.categoria;
    form.refeicao.value = r.refeicao || 'refeicao';
    form.pais.value = r.pais;
    form.regiao.value = r.regiao || '';
    form.sabor.value = r.sabor || 'salgado';
    form.dificuldade.value = r.dificuldade || 'fácil';
    form.tempo.value = r.tempo || '';
    form.porcoes.value = r.porcoes || '';
    form.ingredientes.value = (r.ingredientes || []).join('\n');
    form.preparo.value = (r.preparo || []).join('\n');
    form.notas.value = r.notas || '';
  } else {
    // Pré-preenche com os filtros ativos — agiliza cadastrar muitos pratos da mesma região.
    const f = estado.filtros;
    if (f.categoria) form.categoria.value = f.categoria;
    if (f.pais) form.pais.value = f.pais;
    if (f.regiao) form.regiao.value = f.regiao;
    if (f.sabor) form.sabor.value = f.sabor;
    if (f.refeicoes.size === 1) form.refeicao.value = [...f.refeicoes][0];
  }
  definirImagemForm(r?.imagem || null);
  atualizarRegioesForm(form.pais.value);
  $('#dlg-detalhe').close();
  $('#dlg-form').showModal();
  form.nome.focus();
}

function definirImagemForm(src) {
  estado.imagemForm = src;
  const img = $('#preview-imagem');
  img.hidden = !src;
  if (src) img.src = src; else img.removeAttribute('src');
  $('#zona-imagem').classList.toggle('tem-imagem', !!src);
  $('#remover-imagem').hidden = !src;
}

// Redimensiona e comprime a imagem para JPEG (uma foto de celular de 5 MB vira ~150 KB).
function processarImagem(arquivo) {
  return new Promise((ok, erro) => {
    if (!arquivo || !arquivo.type.startsWith('image/')) return erro(new Error('Arquivo não é uma imagem'));
    const leitor = new FileReader();
    leitor.onerror = () => erro(leitor.error);
    leitor.onload = () => {
      const img = new Image();
      img.onerror = () => erro(new Error('Não foi possível ler a imagem'));
      img.onload = () => {
        const escala = Math.min(1, MAX_LADO_IMAGEM / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * escala);
        c.height = Math.round(img.height * escala);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        ok(c.toDataURL('image/jpeg', 0.82));
      };
      img.src = leitor.result;
    };
    leitor.readAsDataURL(arquivo);
  });
}

async function receberArquivo(arquivo) {
  try {
    definirImagemForm(await processarImagem(arquivo));
  } catch (e) {
    toast(e.message);
  }
}

const linhas = txt => txt.split('\n').map(s => s.trim()).filter(Boolean);

async function salvarForm(ev) {
  ev.preventDefault();
  const form = ev.target;
  const base = estado.editando || { id: novoId(), criado: Date.now(), favorito: false };
  const r = {
    ...limparParaSalvar(base),
    nome: form.nome.value.trim(),
    categoria: form.categoria.value,
    refeicao: form.refeicao.value,
    pais: form.pais.value.trim(),
    regiao: form.regiao.value.trim(),
    sabor: form.sabor.value,
    dificuldade: form.dificuldade.value,
    tempo: Number(form.tempo.value) || 0,
    porcoes: Number(form.porcoes.value) || 0,
    ingredientes: linhas(form.ingredientes.value),
    preparo: linhas(form.preparo.value),
    notas: form.notas.value.trim(),
    imagem: estado.imagemForm,
    semFotoAuto: !estado.imagemForm || undefined,
    credito: estado.imagemForm && estado.imagemForm === base.imagem ? base.credito : undefined,
    atualizado: Date.now(),
  };
  if (r.livro) { r.editado = true; r.meta = undefined; }
  await DB.salvar(r);
  const i = estado.receitas.findIndex(x => x.id === r.id);
  prepararReceita(r);
  if (i >= 0) estado.receitas[i] = r; else estado.receitas.push(r);
  $('#dlg-form').close();
  atualizarDatalists();
  aplicar();
  toast(estado.editando ? 'Receita atualizada' : 'Receita adicionada');
}

async function excluirAtual() {
  const r = estado.editando;
  if (!r) return;
  if (r.livro) {
    // Receita do livro: tira da lista (dá para trazer de volta no Backup)
    if (!confirm(`Tirar “${r.nome}” da sua lista? Dá para trazer de volta em Backup.`)) return;
    await DB.salvar({ id: r.id, meta: true, oculto: true });
  } else {
    if (!confirm(`Excluir “${r.nome}”? Não dá para desfazer.`)) return;
    await DB.excluir(r.id);
  }
  estado.receitas = estado.receitas.filter(x => x.id !== r.id);
  $('#dlg-form').close();
  aplicar();
  toast(r.livro ? 'Receita tirada da lista' : 'Receita excluída');
}

async function desfazerEdicao() {
  const r = estado.editando;
  if (!r?.livro || !confirm(`Voltar “${r.nome}” para a versão do livro? Suas mudanças nela se perdem.`)) return;
  await DB.salvar({ id: r.id, meta: true, favorito: !!r.favorito });
  $('#dlg-form').close();
  await carregar();
  toast('Receita voltou para a versão do livro');
}

async function restaurarOcultas() {
  const ocultas = (await DB.todas()).filter(x => x.meta && x.oculto);
  for (const x of ocultas) await DB.excluir(x.id);
  await carregar();
  infoArmazenamento();
  toast(`${ocultas.length} receitas do livro de volta`);
}

async function alternarFavorito(id) {
  const r = estado.receitas.find(x => x.id === id);
  if (!r) return;
  r.favorito = !r.favorito;
  if (r.livro && !r.editado) {
    await DB.salvar({ id: r.id, meta: true, favorito: r.favorito });
    $$(`[data-fav="${id}"]`).forEach(b => { b.classList.toggle('ativo', r.favorito); b.textContent = r.favorito ? '★' : '☆'; });
    if (estado.filtros.favoritos) aplicar();
    return;
  }
  await DB.salvar(limparParaSalvar(r));
  $$(`[data-fav="${id}"]`).forEach(b => {
    b.classList.toggle('ativo', r.favorito);
    b.textContent = r.favorito ? '★' : '☆';
  });
  if (estado.filtros.favoritos) aplicar();
}

// ---------- backup ----------

async function exportar() {
  const dados = { app: 'livro-de-receitas', versao: 2, exportado: new Date().toISOString(), receitas: await DB.todas(), cardapio: CARDAPIO.exportar() };
  const blob = new Blob([JSON.stringify(dados)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `receitas-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function importar(arquivo) {
  try {
    const json = JSON.parse(await arquivo.text());
    const lista = Array.isArray(json) ? json : json.receitas;
    if (!Array.isArray(lista)) throw new Error('Formato inválido');
    if (json.cardapio) CARDAPIO.importar(json.cardapio);
    const metas = lista.filter(r => r && r.meta && r.id);
    const validas = lista
      .filter(r => r && !r.meta && r.nome && r.pais)
      .map(r => ({
        ...limparParaSalvar(r),
        id: r.id || novoId(),
        criado: r.criado || Date.now(),
        categoria: catPorId[r.categoria] ? r.categoria : 'outros',
        refeicao: r.refeicao || 'refeicao',
        sabor: r.sabor === 'doce' ? 'doce' : 'salgado',
        ingredientes: Array.isArray(r.ingredientes) ? r.ingredientes : linhas(r.ingredientes || ''),
        preparo: Array.isArray(r.preparo) ? r.preparo : linhas(r.preparo || ''),
      }));
    if ($('#importar-substituir').checked) {
      const minhas = estado.receitas.filter(r => !r.livro).length;
      if (!confirm(`Isso apaga as suas ${minhas} receitas (e o que você mudou nas do livro) e coloca ${validas.length} no lugar. Continuar?`)) return;
      await DB.limpar();
    }
    await DB.salvarVarias([...validas, ...metas]);
    await carregar();
    $('#dlg-backup').close();
    toast(`${validas.length} receitas importadas`);
  } catch (e) {
    toast('Erro ao importar: ' + e.message);
  }
}

async function infoArmazenamento() {
  const el = $('#info-armazenamento');
  const minhas = estado.receitas.filter(r => !r.livro).length;
  let txt = `${minhas} receitas suas e ${estado.receitas.length - minhas} do livro.`;
  const ocultas = (await DB.todas()).filter(x => x.meta && x.oculto).length;
  $('#restaurar-ocultas').hidden = !ocultas;
  $('#restaurar-ocultas').textContent = `↺ Trazer de volta ${ocultas} receita${ocultas === 1 ? '' : 's'} do livro que você tirou`;
  if (navigator.storage?.estimate) {
    const { usage, quota } = await navigator.storage.estimate();
    txt += ` Usando ${(usage / 1048576).toFixed(1)} MB de ${(quota / 1048576 / 1024).toFixed(1)} GB disponíveis.`;
  }
  el.textContent = txt;
}

// ---------- eventos ----------

function ligarEventos() {
  let tBusca;
  $('#busca').addEventListener('input', e => {
    clearTimeout(tBusca);
    tBusca = setTimeout(() => { estado.filtros.busca = e.target.value.trim(); aplicar(); }, 150);
  });

  // Barra de categorias: setas e roda do mouse rolam na horizontal
  const barra = $('#categorias');
  const atualizarSetas = () => {
    $('.rolar-esq').classList.toggle('oculto', barra.scrollLeft < 4);
    $('.rolar-dir').classList.toggle('oculto', barra.scrollLeft + barra.clientWidth >= barra.scrollWidth - 4);
  };
  barra.addEventListener('scroll', atualizarSetas, { passive: true });
  window.addEventListener('resize', atualizarSetas);
  atualizarSetas();
  $$('[data-rolar]').forEach(b => b.addEventListener('click', () => {
    barra.scrollBy({ left: Number(b.dataset.rolar) * barra.clientWidth * 0.7, behavior: 'smooth' });
  }));
  barra.addEventListener('wheel', e => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || barra.scrollWidth <= barra.clientWidth) return;
    e.preventDefault();
    barra.scrollLeft += e.deltaY;
  }, { passive: false });

  $('#categorias').addEventListener('click', e => {
    const b = e.target.closest('.cat');
    if (!b) return;
    const id = b.dataset.cat;
    estado.filtros.categoria = estado.filtros.categoria === id ? '' : id;
    aplicar();
  });

  $('#f-sabor').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    estado.filtros.sabor = b.dataset.sabor;
    aplicar();
  });

  $('#f-refeicao').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const s = estado.filtros.refeicoes;
    s.has(b.dataset.ref) ? s.delete(b.dataset.ref) : s.add(b.dataset.ref);
    aplicar();
  });

  $('#f-tempo').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    estado.filtros.tempo = Number(b.dataset.tempo);
    aplicar();
  });

  $('#f-paises').addEventListener('click', e => {
    const seta = e.target.closest('[data-abrir]');
    if (seta) {
      const p = seta.dataset.abrir;
      estado.paisesAbertos.has(p) ? estado.paisesAbertos.delete(p) : estado.paisesAbertos.add(p);
      renderPaises();
      return;
    }
    const b = e.target.closest('[data-pais]');
    if (!b) return;
    const f = estado.filtros;
    const pais = b.dataset.pais, regiao = b.dataset.regiao || '';
    if (f.pais === pais && f.regiao === regiao && pais) { f.pais = ''; f.regiao = ''; }
    else { f.pais = pais; f.regiao = regiao; if (pais) estado.paisesAbertos.add(pais); }
    aplicar();
  });

  $('#busca-pais').addEventListener('input', renderPaises);
  $('#f-favoritos').addEventListener('change', e => { estado.filtros.favoritos = e.target.checked; aplicar(); });
  $('#f-com-foto').addEventListener('change', e => { estado.filtros.comFoto = e.target.checked; aplicar(); });
  $('#ordenar').addEventListener('change', e => { estado.ordenar = e.target.value; aplicar(); });

  $('#limpar-filtros').addEventListener('click', limparFiltros);

  $('#chips-ativos').addEventListener('click', e => {
    const b = e.target.closest('[data-tirar]');
    if (!b) return;
    const k = b.dataset.tirar, f = estado.filtros;
    if (k.startsWith('ref:')) f.refeicoes.delete(k.slice(4));
    else if (k === 'busca') { f.busca = ''; $('#busca').value = ''; }
    else if (k === 'pais') { f.pais = ''; f.regiao = ''; }
    else if (k === 'favoritos') { f.favoritos = false; $('#f-favoritos').checked = false; }
    else if (k === 'comFoto') { f.comFoto = false; $('#f-com-foto').checked = false; }
    else if (k === 'tempo') f.tempo = 0;
    else if (k === 'geladeira') { $('[data-gel-limpar]')?.click(); return; }
    else f[k] = '';
    aplicar();
  });

  // Cartões
  $('#grade').addEventListener('click', e => {
    const fav = e.target.closest('[data-fav]');
    if (fav) { e.stopPropagation(); alternarFavorito(fav.dataset.fav); return; }
    const c = e.target.closest('.cartao');
    if (c) abrirDetalhe(c.dataset.id);
  });
  $('#grade').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.classList.contains('cartao')) abrirDetalhe(e.target.dataset.id);
  });

  // Rolagem infinita
  new IntersectionObserver(entradas => {
    if (entradas[0].isIntersecting) renderMais();
  }, { rootMargin: '600px' }).observe($('#sentinela'));

  // Diálogos
  $('#dlg-detalhe').addEventListener('click', e => {
    const b = e.target.closest('[data-escala="receita"] button');
    if (b) mudarEscalaReceita(b);
  });
  document.addEventListener('click', e => {
    if (e.target.closest('[data-fechar]')) e.target.closest('dialog').close();
    const ed = e.target.closest('[data-editar]');
    if (ed) abrirForm(estado.receitas.find(r => r.id === ed.dataset.editar));
    const fav = e.target.closest('#dlg-detalhe [data-fav]');
    if (fav) alternarFavorito(fav.dataset.fav);
    if (e.target.closest('[data-acao="nova"]')) abrirForm();
  });
  // Fechar clicando fora
  $$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

  $('#btn-nova').addEventListener('click', () => abrirForm());
  $('#btn-backup').addEventListener('click', () => { infoArmazenamento(); $('#dlg-backup').showModal(); });
  $('#exportar').addEventListener('click', exportar);
  $('#importar').addEventListener('change', e => { if (e.target.files[0]) importar(e.target.files[0]); e.target.value = ''; });

  // Formulário
  const form = $('#form-receita');
  form.addEventListener('submit', salvarForm);
  form.pais.addEventListener('input', e => atualizarRegioesForm(e.target.value.trim()));
  $('#btn-excluir').addEventListener('click', excluirAtual);
  $('#btn-desfazer').addEventListener('click', desfazerEdicao);
  $('#restaurar-ocultas').addEventListener('click', restaurarOcultas);

  // Imagem: clique, arrastar, colar, URL
  $('#input-imagem').addEventListener('change', e => { receberArquivo(e.target.files[0]); e.target.value = ''; });
  const zona = $('#zona-imagem');
  zona.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#input-imagem').click(); } });
  ['dragenter', 'dragover'].forEach(t => zona.addEventListener(t, e => { e.preventDefault(); zona.classList.add('arrastando'); }));
  ['dragleave', 'drop'].forEach(t => zona.addEventListener(t, e => { e.preventDefault(); zona.classList.remove('arrastando'); }));
  zona.addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (f) receberArquivo(f); });
  document.addEventListener('paste', e => {
    if (!$('#dlg-form').open) return;
    const item = [...(e.clipboardData?.items || [])].find(i => i.type.startsWith('image/'));
    if (item) { e.preventDefault(); receberArquivo(item.getAsFile()); }
  });
  $('#url-imagem').addEventListener('change', e => {
    const url = e.target.value.trim();
    if (url) definirImagemForm(url);
    e.target.value = '';
  });
  $('#remover-imagem').addEventListener('click', () => definirImagemForm(null));

  // Menu lateral no celular
  $('#btn-menu').addEventListener('click', () => document.body.classList.add('lateral-aberta'));
  $('#fechar-lateral').addEventListener('click', () => document.body.classList.remove('lateral-aberta'));
  document.body.addEventListener('click', e => { if (e.target === document.body) document.body.classList.remove('lateral-aberta'); });

  // Altura real do topo (para o menu lateral fixo)
  const medirTopo = () => document.documentElement.style.setProperty('--topo-h', $('.topo').offsetHeight + 'px');
  window.addEventListener('resize', medirTopo);
  medirTopo();

  // Atalho: "/" foca a busca
  document.addEventListener('keydown', e => {
    if (e.key === '/' && !e.target.closest('input, textarea, select') && !document.querySelector('dialog[open]')) {
      e.preventDefault();
      $('#busca').focus();
    }
  });
}

function limparFiltros() {
  estado.filtros = { busca: '', categoria: '', sabor: '', refeicoes: new Set(), pais: '', regiao: '', tempo: 0, favoritos: false, comFoto: false };
  $('#busca').value = '';
  $('#busca-pais').value = '';
  $('#f-favoritos').checked = false;
  $('#f-com-foto').checked = false;
  aplicar();
}

// ---------- início ----------

// Receitas do livro (caps. 2 a 10) vêm do arquivo; o banco guarda as suas receitas
// e, para as do livro, só o que você mudou (favorito, oculta, ou a receita editada).
const CAP_NOME = Object.fromEntries(CAPITULOS.map(c => [c.n, c.titulo]));

async function carregar() {
  const banco = await DB.todas();
  const porId = Object.fromEntries(banco.map(r => [r.id, r]));
  const livro = [];
  for (const base of RECEITAS_LIVRO) {
    const salvo = porId[base.id];
    if (salvo?.oculto) continue;
    let r;
    if (salvo && !salvo.meta) r = { ...salvo, livro: base.livro, editado: true };
    else {
      r = { ...base, favorito: !!salvo?.favorito };
      const f = FOTOS.foto(base.id, base.wiki, fotoLivroChegou);
      if (f?.url) { r.imagem = f.url; r.credito = { fonte: 'Wikipédia', url: f.pagina }; }
      else if (f?.tentado) r.fotoTentada = true;
    }
    livro.push(r);
  }
  const ids = new Set(RECEITAS_LIVRO.map(r => r.id));
  const minhas = banco.filter(r => !r.meta && !ids.has(r.id));
  estado.receitas = [...minhas, ...livro].map(prepararReceita);
  GELADEIRA.recalcular();
  atualizarDatalists();
  aplicar();
  FOTOS.carregarFaltando(minhas, fotoChegou);
}

function fotoLivroChegou(id, f) {
  const r = estado.receitas.find(x => x.id === id);
  if (!r || r.editado) return;
  if (f?.url) { r.imagem = f.url; r.credito = { fonte: 'Wikipédia', url: f.pagina }; }
  else r.fotoTentada = true;
  fotoChegou(r);
}

// Troca a capa pela foto assim que ela chega, sem redesenhar a lista.
function fotoChegou(r) {
  if (!r.imagem) {
    $$(`.cartao[data-id="${r.id}"] .capa-texto`).forEach(el => el.classList.toggle('carregando', false));
    return;
  }
  $$(`.cartao[data-id="${r.id}"] .capa-texto`).forEach(el => {
    const img = new Image();
    img.alt = '';
    img.onload = () => el.replaceWith(img);
    img.src = r.imagem;
  });
  if (estado.filtros.comFoto) { clearTimeout(fotoChegou.t); fotoChegou.t = setTimeout(aplicar, 400); }
}

// Limpeza única: o Cap. 1 (temperos e os pratos que vêm junto) fica todo na aba
// "Cap. 1 — Temperos", fora da lista de receitas. Tira do banco os exemplos antigos
// e os pratos do Cap. 1 que a versão anterior colocou ali, se nunca foram editados.
async function arrumarBanco() {
  const VERSAO = 'livro-v2';
  if (await DB.getMeta(VERSAO)) return;
  const exemplos = new Set(RECEITAS_EXEMPLO.map(r => r.nome));
  for (const r of await DB.todas()) {
    const doLivro = r.id.startsWith('livro-');
    const exemplo = exemplos.has(r.nome) && !r.imagem;
    if ((doLivro || exemplo) && !r.atualizado && !r.favorito) await DB.excluir(r.id);
  }
  await DB.setMeta('exemplos-carregados', true);
  await DB.setMeta(VERSAO, true);
}

async function iniciar() {
  renderCategorias();
  renderFiltrosFixos();
  ligarEventos();

  await arrumarBanco();
  GELADEIRA.iniciar();
  GELADEIRA.ouvir(aplicar);
  await carregar();
  TEMPEROS.iniciar();
  CARDAPIO.iniciar();
  ROLETA.iniciar();
}

iniciar().catch(e => {
  console.error(e);
  toast('Erro ao abrir o banco de dados do navegador.');
});
