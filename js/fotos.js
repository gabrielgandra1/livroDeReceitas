// Fotos automáticas da Wikipédia para as receitas do livro.
// O navegador busca a foto principal do artigo do prato (API pública da Wikipédia),
// guarda o endereço no banco local e não busca de novo. Se você colocar sua própria
// foto na receita, ela tem prioridade.

const FOTOS = (() => {
  const TENTAR_DE_NOVO = 7 * 24 * 3600 * 1000; // se não achou, tenta de novo em 7 dias
  const fila = [];
  let ativos = 0;

  async function buscar(titulos) {
    for (const t of titulos) {
      const [lang, ...resto] = t.split(':');
      const titulo = resto.join(':').replace(/ /g, '_');
      try {
        const resp = await fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titulo)}`);
        if (!resp.ok) continue;
        const j = await resp.json();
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
  };
})();
