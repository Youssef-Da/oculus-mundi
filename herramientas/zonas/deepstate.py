"""Mapas de DeepState: descarga, historial y clasificación de sus polígonos. Lo usan ucrania.py y ucrania_historia.py."""
import json, os, sys, time, urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
from shapely import force_2d
from shapely.geometry import shape
from shapely.ops import unary_union

API = 'https://deepstatemap.live/api/history'
UA = {'User-Agent': 'oculus-mundi (https://github.com/Youssef-Da/oculus-mundi)'}
# El contorno de geoBoundaries incluye aguas interiores y costeras (unos 640.000 km²): los porcentajes del país se
# calculan sobre la superficie oficial de Ucrania.
SUPERFICIE_UCRANIA = 603_628
# Los nombres de los polígonos cambian con los años (al principio, solo en ucraniano); sus colores, no.
COLOR = {'#a52714': 'ocupado', '#0f9d58': 'liberado', '#0288d1': 'liberado', '#bcaaa4': 'gris', '#bdbdbd': 'gris'}


def bajar(url, destino):
    for intento in range(3):
        try:
            datos = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120).read()
            json.loads(datos)  # que sea JSON entero antes de guardarlo
            Path(destino).write_bytes(datos)
            return
        except Exception as e:
            if intento == 2: raise
            print('  reintento', url, e)
            time.sleep(5 * (intento + 1))


def cargar(descargar=False):
    """(último mapa, su hora, historial en orden de fecha)."""
    os.makedirs('z', exist_ok=True)
    if descargar or not os.path.exists('z/ds.json'): bajar(f'{API}/last', 'z/ds.json')
    if descargar or not os.path.exists('z/ds-historial.json'): bajar(f'{API}/public', 'z/ds-historial.json')
    ultimo = json.load(open('z/ds.json'))
    historial = sorted((h for h in json.load(open('z/ds-historial.json')) if h.get('status')), key=lambda h: h['createdAt'])
    # El id de cada mapa de DeepState es su marca de tiempo Unix.
    return ultimo, datetime.fromtimestamp(ultimo['id'], timezone.utc), historial


def mapa_en(historial, limite):
    """(entrada del historial, polígonos) del mapa vigente en esa fecha; None si es anterior al primero."""
    previos = [h for h in historial if h['createdAt'] <= limite]
    if not previos: return None
    h = previos[-1]
    ruta = f'z/ds-{h["id"]}.json'
    if not os.path.exists(ruta): bajar(f'{API}/{h["id"]}/geojson', ruta)
    return h, json.load(open(ruta))['features']


def hace(ahora, dias):
    return (ahora - timedelta(days=dias)).strftime('%Y-%m-%dT%H:%M:%S')


def base():
    """(contorno de Ucrania, óblasts por id)."""
    b = {f['properties']['id']: f for f in json.load(open(AQUI / 'fijos/ucrania-base.geojson'))['features']}
    return shape(b.pop('ucrania')['geometry']).buffer(0), b


def capas(features, ukr):
    """Une los polígonos de un mapa por lo que dicen: ocupado, gris, crimea y ordlo (el Donbás de 2014)."""
    grupos = {k: [] for k in ('ocupado', 'liberado', 'gris', 'crimea', 'ordlo')}
    for f in features:
        # Los mapas de 2022 guardan algunas zonas (todo Jersón) dentro de una GeometryCollection.
        partes = [g for g in f['geometry'].get('geometries', [f['geometry']]) if g['type'] in ('Polygon', 'MultiPolygon')]
        if not partes: continue
        n, color = f['properties'].get('name', ''), (f['properties'].get('fill') or '').lower()
        g = unary_union([force_2d(shape(p)).buffer(0) for p in partes])
        if 'territories.crimea' in n or 'Tuzla' in n: grupos['crimea'].append(g)
        elif 'territories.ordlo' in n: grupos['ordlo'].append(g)
        elif color in COLOR: grupos[COLOR[color]].append(g)
    return {k: unary_union(v).intersection(ukr) for k, v in grupos.items()}


def control(features, ukr):
    """Devuelve (crimea, ordlo, ocupado, gris) de un mapa actual de DeepState."""
    c = capas(features, ukr)
    ordlo = c['ordlo'].difference(c['liberado']).difference(c['crimea'])
    ocupado = unary_union([c['ocupado'], c['crimea'], ordlo]).difference(c['liberado'])
    return c['crimea'], ordlo, ocupado, c['gris'].difference(ocupado)
