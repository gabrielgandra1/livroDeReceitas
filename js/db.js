// Armazenamento no navegador via IndexedDB (aguenta milhares de receitas com fotos,
// ao contrário do localStorage, que tem limite de ~5 MB).

const DB = (() => {
  const NOME = 'livro-de-receitas';
  const VERSAO = 1;
  const STORE = 'receitas';
  let conexao;

  function abrir() {
    if (conexao) return Promise.resolve(conexao);
    return new Promise((ok, erro) => {
      const req = indexedDB.open(NOME, VERSAO);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta');
        }
      };
      req.onsuccess = () => { conexao = req.result; ok(conexao); };
      req.onerror = () => erro(req.error);
    });
  }

  async function tx(store, modo, fn) {
    const db = await abrir();
    return new Promise((ok, erro) => {
      const t = db.transaction(store, modo);
      const s = t.objectStore(store);
      const res = fn(s);
      t.oncomplete = () => ok(res && 'result' in res ? res.result : res);
      t.onerror = () => erro(t.error);
      t.onabort = () => erro(t.error);
    });
  }

  return {
    todas: () => tx(STORE, 'readonly', s => s.getAll()),
    salvar: r => tx(STORE, 'readwrite', s => s.put(r)),
    salvarVarias: lista => tx(STORE, 'readwrite', s => { lista.forEach(r => s.put(r)); }),
    excluir: id => tx(STORE, 'readwrite', s => s.delete(id)),
    limpar: () => tx(STORE, 'readwrite', s => s.clear()),
    getMeta: chave => tx('meta', 'readonly', s => s.get(chave)),
    setMeta: (chave, valor) => tx('meta', 'readwrite', s => s.put(valor, chave)),
  };
})();
