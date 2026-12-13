import re, json, sys, unicodedata, glob, os

CAPS = sys.argv[1]
OUT = sys.argv[2]

PAIS = {
    'EUA': ('Estados Unidos', ''), 'Coreia': ('Coreia do Sul', ''), 'Inglaterra': ('Reino Unido', 'Inglaterra'),
    'Índia (Goa)': ('Índia', 'Goa'), 'Brasil (SC)': ('Brasil', 'Sul'), 'México e EUA': ('México', 'Tex-Mex'),
    'Israel e Norte da África': ('Israel', ''), 'Egito e Líbano': ('Egito', ''),
}
NOTA_ORIGEM = {'México e EUA', 'Israel e Norte da África', 'Egito e Líbano', 'Índia (Goa)', 'Brasil (SC)'}

CAP_INFO = {
    2: ('aves', 'refeicao'), 3: ('carnes', 'refeicao'), 4: ('peixes', 'refeicao'), 5: ('massas', 'refeicao'),
    6: ('arroz', 'refeicao'), 7: ('sopas', 'refeicao'), 8: ('vegetariano', 'refeicao'), 9: ('paes', 'lanche'), 10: ('doces', 'sobremesa'),
}

def slug(s):
    s = unicodedata.normalize('NFD', s.lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

def split_top(txt):
    """separa por vírgula fora de parênteses"""
    out, cur, d = [], '', 0
    for i, ch in enumerate(txt):
        if ch == '(':
            d += 1
        elif ch == ')':
            d -= 1
        fim_frase = ch == '.' and txt[i + 1:i + 2] == ' ' and not cur.endswith('Cap')
        decimal = ch == ',' and txt[i - 1:i].isdigit() and txt[i + 1:i + 2].isdigit()  # "1,5 kg"
        if ((ch == ',' and not decimal) or fim_frase) and d == 0:
            out.append(cur); cur = ''
        else:
            cur += ch
    out.append(cur)
    return [x.strip().rstrip('.').strip() for x in out if x.strip().rstrip('.').strip()]

RE_CAB = re.compile(r'^([A-ZÀ-Ú][^,:.()]{0,32}):\s+')

def ingredientes(txt):
    txt = txt.strip()
    # quebra em frases quando a próxima começa com "Título:"
    partes = re.split(r'\.\s+(?=[A-ZÀ-Ú][^,:.()]{0,32}:\s)', txt)
    lista = []
    for p in partes:
        m = RE_CAB.match(p)
        if m:
            lista.append('## ' + m.group(1))
            p = p[m.end():]
        for it in split_top(p):
            lista.append(it[0].upper() + it[1:] if it[0].isalpha() and not lista else it)
    # primeira letra maiúscula só no primeiro item fica estranho: padroniza tudo minúsculo exceto início
    return [x if x.startswith('## ') else x[0].upper() + x[1:] for x in lista]

def categoria(cap, secao, nome):
    n = nome.lower()
    if cap == 3:
        return 'carnes'
    if cap == 9:
        if secao.startswith('Pães'):
            return 'paes'
        if re.search(r'sandu|croque|bánh mì|bao', n):
            return 'lanches'
        if re.search(r'torta|quiche|spanakopita', n):
            return 'tortas'
        return 'salgados'
    if cap == 10:
        if re.search(r'\bbolo|cake|bread|pudding|basbousa|tres leches|brownie', n):
            return 'bolos'
        if re.search(r'torta|tarte|tart\b|pastel de nata', n):
            return 'tortas'
        if re.search(r'mousse|panna cotta|tiramis|crema|pudim|manjar|mahalabia|suspiro|kheer|sütlaç|clafoutis', n):
            return 'sobremesas'
        return 'doces'
    if cap == 8 and re.search(r'salada|tabule|fattoush|som tam|gado', n):
        return 'saladas'
    return CAP_INFO[cap][0]

def refeicao(cap, secao, nome, cat):
    n = nome.lower()
    if cap == 10:
        return 'cafe' if re.search(r'pancake|crêpe|syrniki|banana bread|scones', n) else 'sobremesa'
    if cap == 9:
        if secao.startswith('Pães'):
            return 'acompanhamento' if re.search(r'naan|chapati|pita|sírio|tortilha|biscuits|cornbread', n) else 'lanche'
        return 'lanche' if cat in ('lanches', 'tortas') or re.search(r'pizza|lahmacun|gözleme|empanada|kimbap', n) else 'petisco'
    if re.search(r'^(arroz|feijão|farofa|purê|batata|tabule|salada|esquites|patatas|gratin|chapati|arroz jeera)', n) and cap in (6, 8):
        return 'acompanhamento'
    if re.search(r'huevos|menemen|shakshuka', n):
        return 'cafe'
    return 'refeicao'

def wiki(nome, pais):
    base = re.sub(r'\s*\(.*?\)\s*', ' ', nome).strip()
    alt = re.search(r'\((.*?)\)', nome)
    t = ['busca:pt:' + base, 'busca:en:' + base]
    if alt and not re.search(r'versão|com |sem ', alt.group(1)):
        t.append('busca:en:' + alt.group(1))
    return t

receitas, capitulos = [], []
for cap in range(2, 11):
    src = open(os.path.join(CAPS, f'Cap{cap}.md'), encoding='utf-8').read().replace('\\*', '*')
    linhas = src.split('\n')
    titulo = re.sub(r'^# ', '', linhas[0]).strip()
    intro = next(l for l in linhas[1:] if l.strip() and not l.startswith('#'))
    capitulos.append(dict(n=cap, titulo=titulo, texto=intro.strip()))
    secao, cur = '', None
    for l in linhas:
        if l.startswith('## '):
            secao = l[3:].strip()
        elif l.startswith('### '):
            origem, nome = l[4:].split(' — ', 1)
            pais, regiao = PAIS.get(origem, (origem, ''))
            cur = dict(id=f'cap{cap}-' + slug(nome)[:48], livro=cap, nome=nome.strip(), pais=pais, regiao=regiao,
                       sabor='doce' if cap == 10 else 'salgado', dificuldade='', tempo=0, porcoes=0,
                       ingredientes=[], preparo=[], notas='', wiki=wiki(nome, pais))
            if origem in NOTA_ORIGEM:
                cur['notas'] = f'Origem: {origem}.'
            if secao:
                cur['secao'] = secao
            cur['categoria'] = categoria(cap, secao, nome)
            cur['refeicao'] = refeicao(cap, secao, nome, cur['categoria'])
            receitas.append(cur)
        elif cur and l.startswith('**Ingredientes'):
            m = re.match(r'\*\*Ingredientes(?: \((\d+) ([^)]+)\))?:\*\*\s*(.*)$', l)
            if m.group(1):
                cur['rendimento'] = dict(n=int(m.group(1)), unidade=m.group(2))
            elif cap <= 8:
                cur['porcoes'] = 4
            cur['ingredientes'] = ingredientes(m.group(3))
        elif cur and re.match(r'\d+\. ', l):
            cur['preparo'].append(re.sub(r'^\d+\.\s+', '', l).strip())
        elif cur and l.strip() and not l.startswith('#'):
            cur['notas'] = (cur['notas'] + ' ' + l.strip()).strip()

# ---------- receitas que usam outras (a lista de compras puxa os ingredientes delas) ----------
LIVRO = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'livro-cap1.json'), encoding='utf-8')) if len(sys.argv) < 4 else json.load(open(sys.argv[3], encoding='utf-8'))
def gramas(lista):
    t = 0
    for l in lista:
        m = re.match(r'^(\d+(?:,\d+)?) g\b', l)
        if m: t += float(m.group(1).replace(',', '.'))
    return t
def mistura(nome):
    n = slug(nome)
    for i, m in enumerate(LIVRO['misturas']):
        if slug(m['nome']).startswith(n) or n.startswith(slug(m['nome'])):
            return i, gramas(m['lista'] if 'lista' in m else [x.strip() for x in m['receita'].split(',')])
    raise SystemExit('mistura não achada: ' + nome)

# (receita, trecho da linha) -> (ref, fator, parte)
MANUAL = [
    ('cap5-lasanha-a-bolonhesa', 'ragù à bolonhesa', 'r:cap3-ragu-a-bolonhesa', 1, None),
    ('cap6-polenta-cremosa', 'ragù do Cap. 3', 'r:cap3-ragu-a-bolonhesa', 1, None),
    ('cap5-bun-thit-nuong', 'porco grelhado com capim', 't:porco-32', 0.5, None),
    ('cap9-banh-mi', 'porco grelhado com capim', 't:porco-32', 0.4, None),
    ('cap7-lamen-de-shoyu-caseiro', 'char siu', 'r:cap3-char-siu-porco-agridoce-assado', 0.3, None),
    ('cap9-mantou-e-bao', 'Char siu', 'r:cap3-char-siu-porco-agridoce-assado', 0.3, None),
    ('cap8-huevos-rancheros', 'frijoles refritos', 'r:cap6-frijoles-refritos', 0.25, None),
    ('cap9-arancini', 'risoto de parmesão', 'r:cap6-risoto-de-parmesao', 2 / 3, None),
    ('cap9-rolinho-primavera', 'Molho agridoce', 'r:cap2-frango-agridoce', 1, 'Molho'),
    ('cap9-korokke', 'Molho tonkatsu', 'r:cap3-tonkatsu', 1, 'Molho'),
    ('cap9-flautas', 'como a tinga', 'r:cap2-tinga-de-pollo', 0.625, None),
    ('cap3-costelinha-barbecue', 'mesmo molho do pulled pork', 'r:cap3-pulled-pork', 1, 'Molho'),
]
ids_validos = {r['id'] for r in receitas}
for r in receitas:
    subs = []
    for linha in r['ingredientes']:
        m = re.match(r'^(\d+(?:,\d+)?) g da mistura ([^(]+?)\s*(?:\(|$)', linha)
        if m:
            i, total = mistura(m.group(2))
            subs.append(dict(linha=linha, ref=f't:mistura-{i}', fator=round(float(m.group(1).replace(',', '.')) / total, 4)))
            continue
        for rid, trecho, ref, fator, parte in MANUAL:
            if r['id'].startswith(rid) and trecho in linha:
                assert ref[2:] in ids_validos or ref.startswith('t:'), ref
                d = dict(linha=linha, ref=ref, fator=round(fator, 4))
                if parte: d['parte'] = parte
                subs.append(d)
    if subs:
        r['sub'] = subs
usados = sum(len(r.get('sub', [])) for r in receitas)
print('linhas que puxam outra receita:', usados)

ids = [r['id'] for r in receitas]
assert len(ids) == len(set(ids)), [i for i in ids if ids.count(i) > 1]
for r in receitas:
    assert r['ingredientes'] and r['preparo'], r['nome']
    if not r['notas']:
        del r['notas']

open(OUT, 'w', encoding='utf-8').write(
    '// Receitas dos capítulos 2 a 10 do documento "Livro de receitas — temperos e pratos do mundo".\n'
    '// Gerado automaticamente. Editar pelo site guarda uma cópia sua no navegador.\n'
    'const CAPITULOS = ' + json.dumps(capitulos, ensure_ascii=False, indent=1) + ';\n\n'
    'const RECEITAS_LIVRO = ' + json.dumps(receitas, ensure_ascii=False, separators=(',', ':')).replace('},{', '},\n{') + ';\n')

from collections import Counter
print(len(receitas), Counter(r['livro'] for r in receitas))
print(Counter(r['categoria'] for r in receitas))
print(Counter(r['refeicao'] for r in receitas))
print(sorted(Counter(r['pais'] for r in receitas).items()))
