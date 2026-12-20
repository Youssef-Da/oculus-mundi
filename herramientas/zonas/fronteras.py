"""Fronteras terrestres entre países para las vistas alejadas del mapa (public/data/fronteras.geojson).

Las líneas de país de OpenFreeMap mezclan tramos de tierra con líneas marítimas (la frontera del río Bravo va en el
mismo trazo que el límite del golfo de México) y marcan como «en disputa» fronteras que no lo están (los Países Bajos).
Natural Earth publica solo las fronteras terrestres, con su clase: aquí se simplifican y se marcan las disputadas,
indefinidas, líneas de control y no reconocidas («d»: 1), que el mapa dibuja a trazos. De cerca se usan las de OpenFreeMap.

    .venv/bin/python fronteras.py      # necesita z/ne_fronteras.geojson (descargar.py)
"""
import json, os
from shapely.geometry import shape, mapping
from zonas_lib import redondear

SALIDA = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'data', 'fronteras.geojson')
FUERA = {'Overlay limit', 'Lease limit'}
DUDOSAS = {'Disputed (please verify)', 'Indefinite (please verify)', 'Line of control (please verify)', 'Indeterminant frontier', 'Unrecognized'}
# Tramos que Natural Earth da por dudosos pero que el mapa dibuja como frontera normal (Marruecos-Argelia: frontera
# fijada por el tratado de 1972, aunque un tramo venga como «indefinido»).
NORMALES = [{'Morocco', 'Algeria'}]
# Líneas que también se dibujan de cerca (en OpenFreeMap no vienen como frontera de país): la línea de alto el fuego
# de Chipre del Norte. Sin simplificar.
CERCA = {'Northern Cyprus'}

feats = []
for f in json.load(open('z/ne_fronteras.geojson'))['features']:
    clase = f['properties']['FEATURECLA']
    if clase in FUERA: continue
    lados = {f['properties']['ADM0_LEFT'], f['properties']['ADM0_RIGHT']}
    cerca = bool(lados & CERCA)
    g = shape(f['geometry'])
    if not cerca: g = g.simplify(0.015, preserve_topology=False)
    if g.is_empty: continue
    m = mapping(g)
    props = {'d': 1} if clase in DUDOSAS and lados not in NORMALES else {}
    if cerca and props: props['c'] = 1
    feats.append({'type': 'Feature', 'properties': props,
                  'geometry': {'type': m['type'], 'coordinates': redondear(json.loads(json.dumps(m['coordinates'])), 4 if cerca else 2)}})
json.dump({'type': 'FeatureCollection', 'features': feats}, open(SALIDA, 'w'), separators=(',', ':'))
print(len(feats), 'líneas ->', os.path.getsize(SALIDA) // 1024, 'KB')
