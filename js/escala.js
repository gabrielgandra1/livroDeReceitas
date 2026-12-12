// Multiplica as quantidades de um texto de ingrediente.
// "4 dentes de alho (20 g)" × 1,5  →  "6 dentes de alho (30 g)"
// Não mexe em tempo e temperatura ("por 30 min", "a 200 °C", "1h30").

const FRACOES = { '¼': 1 / 4, '½': 1 / 2, '¾': 3 / 4, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 1 / 8 };
const FRAC_TXT = [[0, ''], [1 / 4, '¼'], [1 / 3, '⅓'], [1 / 2, '½'], [2 / 3, '⅔'], [3 / 4, '¾'], [1, '']];

// número misto (1½, 1 ½, 1 1/2), fração (1/2, ½) ou decimal (2,5)
const RE_NUM = /(\d+\s?[¼½¾⅓⅔⅛]|\d+ \d+\/\d+|\d+\/\d+|[¼½¾⅓⅔⅛]|\d+(?:,\d+)?)/g;
const RE_NAO_ESCALA = /^\s*(?:min\b|minutos?|h\b|h\d|horas?|dias?|°|º|s\b|segundos?|%|x(?=\s|$))/i;
const RE_METRICA = /^\s*(?:g|kg|ml|l|litros?)\b/i;

function lerNumero(t) {
  t = t.trim();
  let m;
  if ((m = t.match(/^(\d+)\s?([¼½¾⅓⅔⅛])$/))) return Number(m[1]) + FRACOES[m[2]];
  if ((m = t.match(/^(\d+) (\d+)\/(\d+)$/))) return Number(m[1]) + m[2] / m[3];
  if ((m = t.match(/^(\d+)\/(\d+)$/))) return m[1] / m[2];
  if (FRACOES[t]) return FRACOES[t];
  return Number(t.replace(',', '.'));
}

function decimal(v, casas = 1) {
  return (Math.round(v * 10 ** casas) / 10 ** casas).toLocaleString('pt-BR', { maximumFractionDigits: casas });
}

// Gramas e ml: arredonda de um jeito que dá para medir.
function formatarMetrica(v) {
  if (v >= 100) return String(Math.round(v / 5) * 5);
  if (v >= 10) return String(Math.round(v));
  return decimal(v, 1);
}

// Colheres, xícaras e unidades: usa frações de cozinha (½, ⅓, ¼).
function formatarMedida(v) {
  const inteiro = Math.floor(v + 1e-9);
  const resto = v - inteiro;
  let melhor = null;
  for (const [f, txt] of FRAC_TXT) {
    if (Math.abs(resto - f) < 0.04) { melhor = [f, txt]; break; }
  }
  if (!melhor) return decimal(v, 1);
  const total = inteiro + (melhor[0] === 1 ? 1 : 0);
  if (!melhor[1]) return String(total);
  return (total ? total : '') + melhor[1];
}

// Devolve HTML com os números alterados destacados.
function escalarHTML(texto, fator) {
  texto = texto ?? '';
  if (!fator || fator === 1) return esc(texto);
  let html = '', ultimo = 0;
  for (const m of texto.matchAll(RE_NUM)) {
    const ini = m.index, fim = ini + m[0].length;
    const depois = texto.slice(fim), antes = texto.slice(0, ini);
    if (RE_NAO_ESCALA.test(depois) || /Cap\.\s*$/.test(antes) || /\d[.,]?$|\dh$/.test(antes)) continue;
    const v = lerNumero(m[0]) * fator;
    // 1000 g vira 1 kg; 1000 ml vira 1 litro
    const grande = depois.match(/^\s*(g|ml)\b/);
    if (grande && v >= 1000) {
      const unid = grande[1] === 'g' ? 'kg' : (v >= 2000 ? 'litros' : 'litro');
      html += esc(texto.slice(ultimo, ini)) + `<b class="esc">${decimal(v / 1000, 2)}</b> ${unid}`;
      ultimo = fim + grande[0].length;
      continue;
    }
    const txt = RE_METRICA.test(depois) ? formatarMetrica(v) : formatarMedida(v);
    html += esc(texto.slice(ultimo, ini)) + `<b class="esc">${txt}</b>`;
    ultimo = fim;
  }
  return html + esc(texto.slice(ultimo));
}

// Lista de ingredientes: "## Título" vira subtítulo e "> texto" vira observação.
function listaIngredientesHTML(lista, fator, checar = true) {
  if (!lista?.length) return '<p class="texto-suave">—</p>';
  return `<ul class="ingredientes">${lista.map(i => {
    if (i.startsWith('## ')) return `<li class="ing-grupo">${esc(i.slice(3))}</li>`;
    if (i.startsWith('> ')) return `<li class="ing-nota">${esc(i.slice(2))}</li>`;
    const corpo = escalarHTML(i, fator);
    return checar ? `<li><label><input type="checkbox"> <span>${corpo}</span></label></li>` : `<li>${corpo}</li>`;
  }).join('')}</ul>`;
}

// Controle − valor + com atalhos. passo de 0,5.
const ATALHOS_ESCALA = [0.5, 1, 1.5, 2, 3];
function controleEscalaHTML(fator, rotulo, nome = 'escala') {
  return `
    <div class="escala" data-escala="${nome}">
      <div class="escala-passo">
        <button type="button" data-passo="-0.5" aria-label="Diminuir" ${fator <= 0.5 ? 'disabled' : ''}>−</button>
        <output>${rotulo}</output>
        <button type="button" data-passo="0.5" aria-label="Aumentar" ${fator >= 20 ? 'disabled' : ''}>+</button>
      </div>
      <div class="escala-atalhos">${ATALHOS_ESCALA.map(a => `<button type="button" data-fator="${a}" class="${a === fator ? 'ativo' : ''}">${a === 1 ? '1×' : formatarMedida(a) + '×'}</button>`).join('')}</div>
    </div>`;
}

function novoFator(atual, botao) {
  if (botao.dataset.fator) return Number(botao.dataset.fator);
  const v = Math.round((atual + Number(botao.dataset.passo)) * 2) / 2;
  return Math.min(20, Math.max(0.5, v));
}
