"""Construye public/data/paises.json a partir de lista.json, regiones.json, gobiernos-*.json y geo.json (de zonas/paises.py).

Busca en Wikipedia la miniatura de cada persona con «wiki» (es:Título o en:Título). Se ejecuta con Python 3 sin dependencias:
    python3 construir.py
"""
import json, sys, time, urllib.parse, urllib.request
from datetime import date
from pathlib import Path

AQUI = Path(__file__).resolve().parent
SALIDA = AQUI.parents[1] / 'public' / 'data' / 'paises.json'
UA = {'User-Agent': 'oculus-mundi/1.0 (https://github.com/Youssef-Da/oculus-mundi)'}

lista = json.load(open(AQUI / 'lista.json'))
regiones = {}
for f in sorted(AQUI.glob('regiones*.json')):
    for p in json.load(open(f)):
        regiones.setdefault(p['iso'], []).extend(p['regiones'])
geo = json.load(open(AQUI / 'geo.json'))
gobiernos = {}
for f in sorted(AQUI.glob('gobiernos-*.json')):
    for g in json.load(open(f)):
        gobiernos[g['iso']] = g


def fotos(titulos_por_idioma):
    """{idioma: [títulos]} -> {(idioma, título): url de la miniatura}"""
    out = {}
    for idioma, titulos in titulos_por_idioma.items():
        titulos = sorted(set(titulos))
        for i in range(0, len(titulos), 40):
            lote = titulos[i:i + 40]
            q = urllib.parse.urlencode({'action': 'query', 'format': 'json', 'formatversion': 2, 'redirects': 1, 'prop': 'pageimages',
                                        'piprop': 'thumbnail', 'pithumbsize': 240, 'titles': '|'.join(lote)})
            r = json.load(urllib.request.urlopen(urllib.request.Request(f'https://{idioma}.wikipedia.org/w/api.php?{q}', headers=UA), timeout=60))['query']
            # Título pedido -> título final (normalizado y redirigido).
            final = {t: t for t in lote}
            for paso in ('normalized', 'redirects'):
                mapa = {x['from']: x['to'] for x in r.get(paso, [])}
                final = {t: mapa.get(v, v) for t, v in final.items()}
            img = {p['title']: p['thumbnail']['source'].split('?')[0] for p in r['pages'] if 'thumbnail' in p}
            falta = {p['title'] for p in r['pages'] if p.get('missing')}
            for t in lote:
                if final[t] in falta: print(f'  no existe {idioma}:{t}', file=sys.stderr)
                elif final[t] in img: out[(idioma, t)] = img[final[t]]
                else: print(f'  sin foto {idioma}:{t}', file=sys.stderr)
            time.sleep(0.5)
    return out


personas = [c for g in gobiernos.values() for c in g.get('lideres', []) + g.get('ministros', []) if c.get('wiki')]
pedir = {}
for c in personas:
    idioma, _, titulo = c['wiki'].partition(':')
    pedir.setdefault(idioma, []).append(titulo)
miniaturas = fotos(pedir)
CAMPOS = ('cargo', 'nombre', 'partido', 'ideologia', 'desde', 'info', 'wiki')


def cargo(c):
    d = {k: c[k] for k in CAMPOS if c.get(k)}
    if c.get('wiki'):
        idioma, _, titulo = c['wiki'].partition(':')
        if (idioma, titulo) in miniaturas: d['foto'] = miniaturas[(idioma, titulo)]
    return d


salida = []
for p in lista:
    iso = p['iso']
    g = gobiernos.get(iso)
    regs = []
    for r in regiones.get(iso, []):
        d = {k: r[k] for k in ('id', 'nombre', 'tipo', 'controla', 'reclama', 'desde', 'resumen') if r.get(k)}
        d['fuentes'] = r.get('fuentes', [])
        d.update(geo[iso]['regiones'].get(r['id'], {}))
        regs.append(d)
    salida.append({
        'iso': iso, 'nombre': p['nombre'], 'encuadre': geo[iso]['encuadre'], 'regiones': regs,
        'gobierno': {'sistema': g['sistema'], 'resumen': g['resumen'], 'lideres': [cargo(c) for c in g['lideres']],
                     'ministros': [cargo(c) for c in g.get('ministros', [])], 'fuentes': g.get('fuentes', []),
                     'actualizado': g.get('actualizado', date.today().isoformat())} if g else None,
    })
    if not g: print('  sin gobierno:', iso, file=sys.stderr)
json.dump(salida, open(SALIDA, 'w'), ensure_ascii=False, separators=(',', ':'))  # compacto: lo descarga la web
n = sum(1 for c in personas if c['wiki'].partition(':')[2] and (c['wiki'].partition(':')[0], c['wiki'].partition(':')[2]) in miniaturas)
print(f'{len(salida)} países, {len(personas)} personas con artículo, {n} con foto ->', SALIDA)
