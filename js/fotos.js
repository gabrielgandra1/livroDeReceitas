// Fotos automáticas da Wikipédia para as receitas do livro.
// O navegador busca a foto principal do artigo do prato (API pública da Wikipédia),
// guarda o endereço no banco local e não busca de novo. Se você colocar sua própria
// foto na receita, ela tem prioridade.

const FOTOS = (() => {
  const TENTAR_DE_NOVO = 7 * 24 * 3600 * 1000; // se não achou, tenta de novo em 7 dias
  const fila = [];
  const pendentes = new Set();
  let ativos = 0;
  // fila para as fotos do livro: no máximo 4 buscas ao mesmo tempo
  const filaFotos = [];
  let rodando = 0;
  function rodarFila() {
    while (rodando < 4 && filaFotos.length) {
      rodando++;
      filaFotos.shift()().finally(() => { rodando--; rodarFila(); });
    }
  }

  // "busca:pt:Termo": pesquisa na Wikipédia e usa a foto do primeiro artigo.
  async function pesquisar(lang, termo) {
    const url = `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search` +
      `&gsrsearch=${encodeURIComponent(termo)}&gsrlimit=1&prop=pageimages|info&piprop=original|thumbnail&pithumbsize=900&inprop=url`;
    const resp = await fetch(url);
    if (!resp.ok) return null;
    const pag = Object.values((await resp.json()).query?.pages || {})[0];
    if (!pag) return null;
    let foto = pag.original?.source;
    if (pag.thumbnail?.source && (pag.original?.width || 0) > 1200) foto = pag.thumbnail.source;
    foto ||= pag.thumbnail?.source;
    if (!foto || /\.svg/i.test(foto)) return null;
    return { url: foto, pagina: pag.fullurl || '', titulo: pag.title };
  }

  async function buscar(titulos) {
    for (const t of titulos) {
      if (t.startsWith('busca:')) {
        const [, lang, ...termo] = t.split(':');
        try {
          const achou = await pesquisar(lang, termo.join(':'));
          if (achou) return achou;
        } catch (e) {
          return undefined; // sem internet
        }
        continue;
      }
      const [lang, ...resto] = t.split(':');
      const titulo = resto.join(':').replace(/ /g, '_');
      try {
        const resp = await fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titulo)}`);
        if (!resp.ok) continue;
        const j = await resp.json();
        if (j.type === 'disambiguation') continue;
        const orig = j.originalimage, mini = j.thumbnail;
        if (!orig && !mini) continue;
        // Imagens grandes: pede uma versão de 900 px (mais leve).
        let url = orig?.source;
        if (mini?.source && orig?.width > 1200) url = mini.source.replace(/\/\d+px-/, '/900px-');
        if (!url) url = mini.source;
        if (/\.svg/i.test(url)) continue; // mapas e desenhos, não foto
        return { url, pagina: j.content_urls?.desktop?.page || '', titulo: j.title };
      } catch (e) {
        return undefined; // sem internet: não marca como tentado
      }
    }
    return null;
  }

  async function processar(r, aoAchar) {
    const achou = await buscar(r.wiki);
    if (achou === undefined) return;
    if (achou) {
      r.imagem = achou.url;
      r.credito = { fonte: 'Wikipédia', url: achou.pagina };
    } else {
      r.fotoTentada = Date.now();
    }
    await DB.salvar(limparParaSalvar(r));
    aoAchar(r);
  }

  function proximo(aoAchar) {
    while (ativos < 3 && fila.length) {
      const r = fila.shift();
      ativos++;
      processar(r, aoAchar).finally(() => { ativos--; proximo(aoAchar); });
    }
  }

  return {
    carregarFaltando(receitas, aoAchar) {
      const agora = Date.now();
      receitas
        .filter(r => r.wiki?.length && !r.imagem && !r.semFotoAuto && !(r.fotoTentada && agora - r.fotoTentada < TENTAR_DE_NOVO))
        .forEach(r => fila.push(r));
      proximo(aoAchar);
    },

    // Para itens que não ficam no banco (pratos do Cap. 1): guarda no localStorage.
    // Devolve a foto já conhecida na hora (ou null) e chama aoAchar quando chegar.
    foto(id, wiki, aoAchar) {
      const chave = 'foto:' + id;
      let salvo = null;
      try { salvo = JSON.parse(localStorage.getItem(chave) || 'null'); } catch (e) { /* ignora */ }
      if (salvo?.url) return salvo;
      if (!wiki?.length) return null;
      if (salvo?.tentado && Date.now() - salvo.tentado < TENTAR_DE_NOVO) return salvo;
      if (!pendentes.has(id)) {
        pendentes.add(id);
        filaFotos.push(() => buscar(wiki).then(achou => {
          if (achou === undefined) return;
          const valor = achou ? { url: achou.url, pagina: achou.pagina } : { tentado: Date.now() };
          try { localStorage.setItem(chave, JSON.stringify(valor)); } catch (e) { /* cheio */ }
          aoAchar(id, achou ? valor : null);
        }).finally(() => pendentes.delete(id)));
        rodarFila();
      }
      return null;
    },
  };
})();
