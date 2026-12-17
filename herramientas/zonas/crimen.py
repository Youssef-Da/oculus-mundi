"""Zonas del crimen organizado en Europa: qué grupo controla o disputa cada barrio.

Lee crimen/<id>.json (uno por foco: grupos, zonas con su geometría, cifra, texto y fuentes) y escribe:
- public/data/zones/<id>.geojson, una feature por zona, con su grupo («faccion») y «estado» disputada si la hay;
- public/data/detalle/<id>.json, la sección «zona por zona»;
- en public/data/conflicts.json, el resumen, los grupos, la nota y las fuentes del foco (y lo crea si es nuevo).

«geometria», partes separadas por «;»:
  osm: <búsqueda>    polígono de OpenStreetMap (Nominatim, con caché en z/osm; pruebe antes con probar_osm.py)
  punto: lat,lon,km  círculo de ese radio, para sitios que en OpenStreetMap son solo un punto
    .venv/bin/python crimen.py            # todos los focos
    .venv/bin/python crimen.py marsella   # solo uno
"""
import json, math, sys
from datetime import date
from pathlib import Path
AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
import os
os.chdir(AQUI)
from shapely.affinity import scale
from shapely.geometry import Point
from shapely.ops import unary_union
from osm import nominatim
from zonas_lib import REPO, escribir, km2
from detalle import escribir_detalle

CONFLICTOS = AQUI.parents[1] / 'public' / 'data' / 'conflicts.json'


def geometria(texto):
    partes = []
    for parte in [p.strip() for p in texto.split(';') if p.strip()]:
        clave, _, valor = parte.partition(':')
        clave, valor = clave.strip(), valor.strip()
        if clave == 'osm':
            partes.append(nominatim(valor)[1])
        elif clave == 'punto':
            lat, lon, radio = (float(x) for x in valor.split(','))
            partes.append(scale(Point(lon, lat).buffer(radio / 111.32, 32), 1 / math.cos(math.radians(lat)), 1))
        else:
            raise SystemExit(f'geometría no entendida: {parte!r}')
    return unary_union(partes).buffer(0)


conflictos = json.load(open(CONFLICTOS))
solo = set(sys.argv[1:])
for fichero in sorted((AQUI / 'crimen').glob('*.json')):
    foco = json.load(open(fichero))
    cid = foco['id']
    if solo and cid not in solo: continue
    print(cid)
    grupos = {f['id'] for f in foco['facciones']}
    zonas, filas = [], []
    for i, z in enumerate(foco['zonas']):
        if z['faccion'] not in grupos: raise SystemExit(f'{cid}/{z["id"]}: grupo desconocido {z["faccion"]!r}')
        g = geometria(z['geometria'])
        if km2(g) > 400: raise SystemExit(f'{cid}/{z["id"]}: {km2(g):.0f} km², demasiado grande para un barrio; revise la búsqueda')
        props = {'faccion': z['faccion'], 'nota': z['nombre']}
        if z.get('estado') == 'disputada': props['estado'] = 'disputada'
        zonas.append((g, props))
        filas.append({'id': z['id'], 'nombre': z['nombre'], 'cifra': z.get('cifra', ''), 'orden': i, 'geom': g.buffer(0.004),
                      'texto': z.get('texto', ''), 'fuentes': z.get('fuentes', [])})
    escribir(f'{REPO}/{cid}.geojson', zonas, tolerancia=0.0002, minimo_km2=0.01)
    escribir_detalle(cid, filas)

    c = next((x for x in conflictos if x['id'] == cid), None)
    if c is None:
        if not foco.get('nuevo'): raise SystemExit(f'{cid}: no existe en conflicts.json y no está marcado como nuevo')
        c = {'id': cid, 'nombre': foco['nombre'], 'paises': foco['paises'], 'centro': foco['centro'], 'encuadre': foco['encuadre'],
             'intensidad': foco['intensidad'], 'region': foco.get('region', 'europa'), 'tipo': 'crimen', 'terminos': foco['terminos']}
        conflictos.append(c)
    for clave in ('resumen', 'facciones', 'nota_zonas', 'fuentes_zonas', 'encuadre', 'centro', 'intensidad'):
        if foco.get(clave): c[clave] = foco[clave]
    c['zonas_actualizadas'] = date.today().isoformat()

with open(CONFLICTOS, 'w') as fh:
    json.dump(conflictos, fh, ensure_ascii=False, indent=2)
    fh.write('\n')
