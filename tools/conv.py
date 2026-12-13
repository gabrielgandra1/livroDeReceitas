import re, json, sys
src = open(sys.argv[1], encoding='utf-8').read().replace('\\*', '*')
lines = src.split('\n')

def section(title_prefix, level='## '):
    out, on = [], False
    for l in lines:
        if l.startswith(level) or (level == '### ' and l.startswith('## ')):
            if on: break
            if l[len(level):].startswith(title_prefix): on = True; continue
        if on: out.append(l)
    return out

def table(sec_lines, idx=0):
    tabs, cur = [], []
    for l in sec_lines:
        if l.startswith('|'):
            cur.append(l)
        elif cur:
            tabs.append(cur); cur = []
    if cur: tabs.append(cur)
    t = tabs[idx]
    rows = []
    for l in t[2:]:
        cells = [c.strip() for c in l.strip().strip('|').split(' | ')]
        rows.append(cells)
    return rows

def para(sec_lines):
    for l in sec_lines:
        if l.strip() and not l.startswith('|') and not l.startswith('#'):
            return l.strip()
    return ''

PAIS = {'EUA': ('Estados Unidos', ''), 'Brasil (SC)': ('Brasil', 'Sul (SC)'), 'Índia (Goa)': ('Índia', 'Goa'),
        'Coreia': ('Coreia do Sul', ''), 'Havaí': ('Estados Unidos', 'Havaí'), 'Inglaterra': ('Reino Unido', 'Inglaterra')}
def pais(p):
    return PAIS.get(p, (p, ''))

out = {}
out['intro'] = {
  'como': para(section('Como usar')),
  'abrev': 'cs = colher de sopa · cc = colher de chá · xíc = xícara (240 ml).',
  'sal': 'Quando o tempero não disser a quantidade, use 2 cc rasas (12 g) por kg. Se o tempero leva shoyu ou molho de peixe, use metade disso.',
}
out['tecnicas'] = [dict(nome=a, como=b, tempo=c) for a, b, c in table(section('Técnicas base', '### '))]
out['marinada'] = [re.sub(r'^- ', '', l).replace('**', '') for l in section('Tempo de marinada', '### ') if l.startswith('- ')]
conv = section('Conversão de colheres', '### ')
out['conversaoTexto'] = para(conv)
out['conversaoSecos'] = table(conv, 0)
out['conversaoFrescos'] = table(conv, 1)
mis = section('Misturas secas')
out['misturasTexto'] = para(mis)
out['misturas'] = []
for nome, receita, uso in table(mis):
    m = re.match(r'(.*) \((.*)\)$', nome)
    out['misturas'].append(dict(nome=m.group(1), pais=m.group(2), receita=receita, uso=uso))

prot = [('frango', 'Temperos para frango', 10), ('bovina', 'Temperos para carne bovina', 10), ('porco', 'Temperos para carne de porco', 10), ('peixe', 'Temperos para peixe', 10)]
out['temperos'] = {}
out['temperosTexto'] = {}
for key, title, _ in prot:
    sec = section(title)
    out['temperosTexto'][key] = para(sec)
    lst = []
    for p, nome, ing, tec in table(sec):
        pp, rg = pais(p)
        lst.append(dict(pais=pp, regiao=rg, nome=nome, ingredientes=ing, tecnica=tec))
    out['temperos'][key] = lst
out['ondeTexto'] = para(section('Onde comprar'))
out['onde'] = [dict(ingrediente=a, onde=b, troca=c) for a, b, c in table(section('Onde comprar'))]

# ovos e legumes (receitas)
out['ovos'] = [dict(pais=a, nome=b, ingredientes=c, como=d) for a, b, c, d in table(section('Temperos para ovos e legumes'))]

# pratos típicos
pt, cur = [], None
for l in section('Pratos típicos'):
    if l.startswith('### '):
        pa, nome = l[4:].split(' — ', 1)
        cur = dict(pais=pa, nome=nome, ingredientes=[], preparo=[]); pt.append(cur)
    elif cur and l.startswith('- '): cur['ingredientes'].append(l[2:])
    elif cur and re.match(r'\d+\. ', l): cur['preparo'].append(re.sub(r'^\d+\. ', '', l))
out['pratos'] = pt
json.dump(out, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print({k: (len(v) if isinstance(v, (list, dict)) else 1) for k, v in out.items()}, {k: len(v) for k, v in out['temperos'].items()})
