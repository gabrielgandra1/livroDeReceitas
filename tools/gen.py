import json, re, sys
d = json.load(open(sys.argv[1], encoding='utf-8'))

def split_ing(s):
    parts, depth, cur = [], 0, ''
    for ch in s:
        if ch == '(': depth += 1
        if ch == ')': depth -= 1
        if ch == ',' and depth == 0:
            parts.append(cur.strip()); cur = ''
        else: cur += ch
    if cur.strip(): parts.append(cur.strip())
    exp = []
    for p in parts:
        if exp and re.match(r'^(deixad|picad|em cubos|ralad)', p):
            exp[-1] += ', ' + p; continue
        if exp and exp[-1].startswith('> '):
            exp[-1] += ', ' + p.rstrip('.'); continue
        pedacos = re.split(r'\. (?=[A-ZÁÉÍÓÚÀ])', p)
        exp.append(pedacos[0].rstrip('.'))
        for q in pedacos[1:]:
            q = q.rstrip('.')
            if re.match(r'^[A-ZÁÉÍÓÚ][\w ]{0,24}: ', q): exp.append(q)
            else: exp.append('> ' + q)
    parts = exp
    out = []
    for p in parts:
        if p.startswith('> '): out.append(p); continue
        m = re.match(r'^([A-ZÁÉÍÓÚ][\w ]{0,24}):\s*(.*)$', p)
        if m:
            out.append('## ' + m.group(1)); p = m.group(2)
        if p: out.append(p[0].upper() + p[1:] if p[0].islower() and not p.startswith(('cs', 'cc', 'xíc')) else p)
    return out

# id, categoria, refeicao, pais, regiao, wiki titles (lang:Title)
META = {
 'Frango jerk': ('jerk', 'aves', 'refeicao', 'Jamaica', '', ['en:Jerk (cooking)', 'pt:Jerk']),
 'Larb': ('larb', 'carnes', 'refeicao', 'Tailândia', '', ['en:Larb']),
 'Frango frito com gochujang': ('frango-gochujang', 'aves', 'refeicao', 'Coreia do Sul', '', ['en:Yangnyeom chicken', 'en:Korean fried chicken']),
 "Shakshuka com za'atar": ('shakshuka', 'vegetariano', 'cafe', 'Israel', '', ['en:Shakshouka', 'pt:Shakshuka']),
 'Dal': ('dal', 'arroz', 'refeicao', 'Índia', '', ['en:Dal', 'en:Dal tadka']),
 'Milanesa napolitana': ('milanesa-napolitana', 'carnes', 'refeicao', 'Argentina', '', ['es:Milanesa a la napolitana', 'en:Milanesa']),
 'Chili com carne': ('chili', 'carnes', 'refeicao', 'México', '', ['en:Chili con carne', 'pt:Chili con carne']),
 'Arroz frito': ('arroz-frito', 'arroz', 'refeicao', 'China', '', ['en:Fried rice', 'en:Yangzhou fried rice']),
 'Goulash': ('goulash', 'carnes', 'refeicao', 'Hungria', '', ['en:Goulash', 'pt:Goulash']),
 'Falafel': ('falafel', 'salgados', 'lanche', 'Líbano', '', ['en:Falafel', 'pt:Falafel']),
 'Lomo saltado': ('lomo-saltado', 'carnes', 'refeicao', 'Peru', '', ['en:Lomo saltado', 'es:Lomo saltado']),
 'Okonomiyaki': ('okonomiyaki', 'salgados', 'lanche', 'Japão', '', ['en:Okonomiyaki']),
 'Adobo de porco': ('adobo-porco', 'carnes', 'refeicao', 'Filipinas', '', ['en:Philippine adobo', 'en:Adobo']),
 'Ratatouille': ('ratatouille', 'vegetariano', 'acompanhamento', 'França', 'Provença', ['en:Ratatouille', 'pt:Ratatouille']),
 'Çılbır (ovo com iogurte)': ('cilbir', 'vegetariano', 'cafe', 'Turquia', '', ['en:Çılbır']),
 'Huevos rancheros': ('huevos-rancheros', 'vegetariano', 'cafe', 'México', '', ['en:Huevos rancheros']),
 'Tortilla de batatas': ('tortilla-batatas', 'vegetariano', 'refeicao', 'Espanha', '', ['en:Spanish omelette', 'es:Tortilla de patatas']),
 'Tamagoyaki (omelete enrolada)': ('tamagoyaki', 'vegetariano', 'cafe', 'Japão', '', ['en:Tamagoyaki']),
 'Ovo mexido com tomate': ('ovo-tomate', 'vegetariano', 'refeicao', 'China', '', ['en:Scrambled eggs with tomatoes', 'en:Tomato and egg soup']),
 'Aloo gobi (batata e couve-flor)': ('aloo-gobi', 'vegetariano', 'acompanhamento', 'Índia', '', ['en:Aloo gobi']),
 'Batata à grega': ('batata-grega', 'vegetariano', 'acompanhamento', 'Grécia', '', ['en:Lemon potatoes', 'en:Greek cuisine']),
 'Caponata': ('caponata', 'vegetariano', 'acompanhamento', 'Itália', 'Sicília', ['en:Caponata', 'pt:Caponata']),
 'Baba ghanoush': ('baba-ghanoush', 'vegetariano', 'petisco', 'Líbano', '', ['en:Baba ghanoush', 'pt:Babaganuche']),
 'Namul (verdura temperada)': ('namul', 'saladas', 'acompanhamento', 'Coreia do Sul', '', ['en:Namul', 'en:Sigeumchi-namul']),
 'Cenoura marroquina': ('cenoura-marroquina', 'saladas', 'acompanhamento', 'Marrocos', '', ['en:Carrot salad']),
}
SUBTITULO = {'Egito e Líbano': 'Egito e Líbano', 'México e EUA': 'México e EUA', 'Israel e Norte da África': 'Israel e Norte da África'}
rec = []
def add(nome, ings, prep, porcoes, origem, grupo):
    k = META[nome]
    rec.append(dict(id='livro-' + k[0], nome=re.sub(r' \(.*\)$', '', nome) if nome.startswith(('Aloo', 'Namul', 'Tamago', 'Çılbır')) else nome,
                    categoria=k[1], refeicao=k[2], sabor='salgado', pais=k[3], regiao=k[4], porcoes=porcoes,
                    dificuldade='fácil', tempo=0, ingredientes=ings, preparo=prep,
                    notas=('Prato típico de ' + origem + '.') if origem in SUBTITULO else '', wiki=k[5], grupo=grupo))
for p in d['pratos']:
    ings = []
    for l in p['ingredientes']: ings += split_ing(l)
    add(p['nome'], ings, p['preparo'], 4, p['pais'], 'pratos')
for o in d['ovos']:
    if o['nome'] == 'Shakshuka': continue
    add(o['nome'], split_ing(o['ingredientes']), [s.strip() + ('' if s.strip().endswith('.') else '.') for s in re.split(r'(?<=\.)\s+', o['como'])], 0, o['pais'], 'ovos')

for k, v in d['temperos'].items():
    for i, t in enumerate(v):
        t['id'] = f'{k}-{i}'
        t['lista'] = split_ing(t['ingredientes'])
for m in d['misturas']:
    m['lista'] = split_ing(m['receita'])
    m['pais'] = {'EUA': 'Estados Unidos'}.get(m['pais'], m['pais'])
d['pratos'] = rec
d['pratosTexto'] = 'São 14 pratos famosos dos seus países, todos com ingredientes baratos. Cada receita serve 4 pessoas.'
d['ovosTexto'] = 'São 11 pratos de ovos e legumes, quase todos com ingredientes de feira e supermercado.'
del d['ovos']
open(sys.argv[2], 'w', encoding='utf-8').write(
  '// Conteúdo do documento "Livro de receitas — temperos e pratos do mundo" (Cap. 1).\n'
  '// Gerado automaticamente; para mudar uma receita, edite pelo site.\n'
  'const LIVRO = ' + json.dumps(d, ensure_ascii=False, indent=1) + ';\n')
print(len(rec), rec[2]['ingredientes'])
