"""Geometría de las fichas de país: el territorio bajo control del Gobierno y cada región especial.

Lee ../paises/regiones.json (qué regiones tiene cada país y cómo dibujarlas en su campo «geometria») y escribe:
- public/data/paises/<iso>.geojson: una feature «estado» y una por región;
- public/data/paises-contorno.geojson: el contorno de cada país, para poder pulsar en él;
- ../paises/geo.json: encuadre del país y encuadre y punto interior de cada región, que usa construir.py.

«geometria» admite, separadas por «;»:
  ADM1: <nombre>   unidad ADM1 de geoBoundaries (también ADM2 y ADM3)
  zona: <c>/<f>    zonas de la facción <f> del conflicto <c> (public/data/zones); varias con «+», p. ej. ucrania/rusia+avance
  NE: <nombre>     zona de Natural Earth (disputadas y escindidas, por BRK_NAME, o un país por ADM0_A3 con «NE: país ABC»)
  osm: <búsqueda>  polígono de OpenStreetMap (Nominatim, con caché en z/osm; pruebe antes con probar_osm.py)
  punto: lat,lon   círculo de unos 8 km («punto: lat,lon,km» para otro radio en km)
  menos ...        resta lo que sigue (p. ej. «ADM1: X; menos NE: Y»)
  dentro           recorta el resultado al territorio del país (zonas de conflicto que cruzan fronteras, como el Sahel)
"""
import json, math, os, re, sys, urllib.request
from pathlib import Path
sys.path.insert(0, '.')
from shapely.geometry import box, mapping, Point, shape
from shapely.affinity import scale
from shapely.ops import unary_union
from zonas_lib import km2, limpiar, redondear

AQUI = Path(__file__).resolve().parent
DATOS = AQUI.parents[1] / 'public' / 'data'
LISTA = AQUI.parent / 'paises' / 'lista.json'
REGIONES = AQUI.parent / 'paises' / 'regiones.json'
# Solo la parte de cada país en esta caja: deja fuera ultramar (Guayana Francesa, Reunión, Caribe...).
# Los países con «"recortar": false» en lista.json (los de fuera de Europa y Oriente Medio) no se recortan.
CAJA = box(-32, 10, 180, 82)
UA = {'User-Agent': 'oculus-mundi'}

ne10 = json.load(open('z/ne10.geojson'))['features']
ne_disp = json.load(open('z/ne_disp.geojson'))['features']


def ne_pais(a3, recortar=True):
    g = unary_union([shape(f['geometry']).buffer(0) for f in ne10 if f['properties']['ADM0_A3'] == a3])
    return g.intersection(CAJA) if recortar else g


def ne(nombre):
    g = [shape(f['geometry']).buffer(0) for f in ne_disp if f['properties']['BRK_NAME'].lstrip('﻿') == nombre]
    if not g: raise SystemExit(f'Natural Earth: no existe {nombre!r}')
    return unary_union(g)


def capa(iso3, nivel):
    destino = f'z/gb/{iso3}-{nivel}.geojson'
    if not os.path.exists(destino):
        meta = json.load(urllib.request.urlopen(urllib.request.Request(f'https://www.geoboundaries.org/api/current/gbOpen/{iso3}/{nivel}/', headers=UA), timeout=120))
        print('descargando', destino)
        open(destino, 'wb').write(urllib.request.urlopen(urllib.request.Request(meta.get('simplifiedGeometryGeoJSON') or meta['gjDownloadURL'], headers=UA), timeout=300).read())
    return [(f['properties']['shapeName'], shape(f['geometry']).buffer(0)) for f in json.load(open(destino))['features']]


def geometria(texto, iso3, base):
    suma, resta, recortar = [], [], False
    for parte in [p.strip() for p in texto.split(';') if p.strip()]:
        lista = suma
        if parte == 'dentro':
            recortar = True
            continue
        if parte.startswith('menos '):
            lista, parte = resta, parte[6:].strip()
        clave, _, valor = parte.partition(':')
        clave, valor = clave.strip(), valor.strip()
        if clave in ('ADM1', 'ADM2', 'ADM3'):
            sel = [g for n, g in capa(iso3, clave) if n == valor]
            if not sel: raise SystemExit(f'{iso3} {clave}: no existe {valor!r}; hay: {sorted(n for n, _ in capa(iso3, clave))[:80]}')
            lista.append(unary_union(sel))
        elif clave == 'zona':
            conflicto, _, facciones = valor.partition('/')
            fc = json.load(open(AQUI.parents[1] / 'public' / 'data' / 'zones' / f'{conflicto}.geojson'))['features']
            sel = [shape(f['geometry']).buffer(0) for f in fc if f['properties']['faccion'] in facciones.split('+')]
            if not sel: raise SystemExit(f'zona {valor!r} vacía')
            lista.append(unary_union(sel))
        elif clave == 'NE':
            # Una región puede quedar fuera de la caja (Groenlandia).
            lista.append(ne_pais(valor[5:].strip(), recortar=False) if valor.startswith('país ') else ne(valor))
        elif clave == 'osm':
            from osm import nominatim
            lista.append(nominatim(valor)[1])
        elif clave == 'punto':
            lat, lon, *radio = (float(x) for x in valor.split(','))
            if radio:  # círculo de verdad: en grados, la longitud se estira con la latitud
                lista.append(scale(Point(lon, lat).buffer(radio[0] / 111.32, 32), 1 / math.cos(math.radians(lat)), 1))
            else:
                lista.append(Point(lon, lat).buffer(0.07))
        else:
            raise SystemExit(f'geometría no entendida: {parte!r}')
    g = unary_union(suma).buffer(0)
    if resta: g = g.difference(unary_union(resta))
    if recortar: g = g.intersection(base)
    return g


def encuadre(g):
    """Encuadre de las partes grandes (sin islas lejanas pequeñas)."""
    partes = list(getattr(g, 'geoms', [g]))
    mayor = max(p.area for p in partes)
    o, s, e, n = unary_union([p for p in partes if p.area >= mayor * 0.04]).bounds
    return [round(o, 3), round(s, 3), round(e, 3), round(n, 3)]


def feature(g, props, tolerancia, minimo=0.05):
    g2 = limpiar(g, tolerancia, minimo_km2=minimo)
    if g2 is None: return None
    m = mapping(g2)
    return {'type': 'Feature', 'properties': props, 'geometry': {'type': m['type'], 'coordinates': redondear(json.loads(json.dumps(m['coordinates'])))}}


lista = json.load(open(LISTA))
regiones = {}
for f in sorted(REGIONES.parent.glob('regiones*.json')):
    for p in json.load(open(f)):
        regiones.setdefault(p['iso'], []).extend(p['regiones'])
os.makedirs(DATOS / 'paises', exist_ok=True)
geo, contornos = {}, []
for p in lista:
    iso, iso3 = p['iso'], p['iso3']
    base = unary_union([ne_pais(a3, p.get('recortar', True)) for a3 in p.get('ne', [iso3])]).buffer(0)
    sup = km2(base)
    tol = 0.0003 if sup < 1000 else 0.004 if sup < 60000 else 0.01 if sup < 1e6 else 0.03 if sup < 3e6 else 0.07
    regs, feats = [], []
    for r in regiones.get(iso, []):
        g = geometria(r['geometria'], iso3, base)
        if g.is_empty: raise SystemExit(f'{iso} {r["id"]}: geometría vacía')
        # Demasiado pequeña para verse: un círculo alrededor. No si los puntos ya llevan su radio.
        if km2(g) < 40 and not re.search(r'punto: [^;]*,[^;]*,', r['geometria']):
            g = g.union(g.centroid.buffer(0.06))
        regs.append((r, g))
    # Lo que el Gobierno no controla se resta del «estado».
    fuera = unary_union([g for r, g in regs if r['tipo'] in ('de-facto', 'ocupada', 'ocupa', 'controlada', 'grupos-armados')] or [Point(0, 0).buffer(0)])
    estado = base.difference(fuera)
    # En los países grandes se quitan los islotes (los fiordos de Noruega pesarían cientos de KB).
    # En los países enormes (Canadá, EE. UU., Rusia) los miles de islotes del Ártico pesarían megas: fuera los de menos de 300 km².
    minimo = 0.05 if sup < 60000 else 20 if sup < 3e6 else 300
    f = feature(estado, {'region': 'estado', 'tipo': 'estado'}, tol, minimo)
    if f: feats.append(f)
    info = {'encuadre': encuadre(base.union(fuera) if regs else base), 'regiones': {}}
    for r, g in regs:
        sup_r = km2(g)
        grande, enorme = sup_r > 60000, sup_r > 1e6
        f = feature(g, {'region': r['id'], 'tipo': r['tipo']}, 0.07 if enorme else 0.02 if grande else min(tol, 0.004),
                    300 if enorme else 20 if grande else 0.05)
        if not f: print('  (vacía)', iso, r['id']); continue
        feats.append(f)
        pt = g.representative_point()
        info['regiones'][r['id']] = {'encuadre': encuadre(g), 'centro': [round(pt.x, 3), round(pt.y, 3)]}
    with open(DATOS / 'paises' / f'{iso}.geojson', 'w') as fh:
        json.dump({'type': 'FeatureCollection', 'features': feats}, fh, ensure_ascii=False, separators=(',', ':'))
    c = feature(base.union(fuera).buffer(0), {'iso': iso}, min(tol, 0.03) if sup < 1000 else 0.15 if sup > 3e6 else 0.1 if sup > 1e6 else 0.05, minimo)
    if c: contornos.append(c)
    geo[iso] = info
    print(f"{iso}: {len(regs)} regiones, {os.path.getsize(DATOS / 'paises' / f'{iso}.geojson') // 1024} KB")
with open(DATOS / 'paises-contorno.geojson', 'w') as fh:
    json.dump({'type': 'FeatureCollection', 'features': contornos}, fh, ensure_ascii=False, separators=(',', ':'))
print('contornos', os.path.getsize(DATOS / 'paises-contorno.geojson') // 1024, 'KB')
json.dump(geo, open(AQUI.parent / 'paises' / 'geo.json', 'w'), ensure_ascii=False, indent=1)
