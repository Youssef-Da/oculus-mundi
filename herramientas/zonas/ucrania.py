import json, sys
sys.path.insert(0, '.')
from shapely.geometry import shape
from shapely.ops import unary_union
from zonas_lib import REPO, escribir, km2
d = json.load(open('z/ds.json'))
ukr = unary_union([shape(f['geometry']).buffer(0) for f in json.load(open('z/gb/UKR-ADM1.geojson'))['features']]).buffer(0)
occ, lib, gris = [], [], []
for f in d['map']['features']:
    if f['geometry']['type'] not in ('Polygon', 'MultiPolygon'): continue
    n = f['properties'].get('name', '')
    g = shape({'type': f['geometry']['type'], 'coordinates': json.loads(json.dumps(f['geometry']['coordinates']).replace(',0]', ']'))}).buffer(0)
    if 'status.occupied' in n or 'territories.crimea' in n or 'territories.ordlo' in n or 'Tuzla' in n: occ.append(g)
    elif 'status.dismissed' in n: lib.append(g)
    elif 'status.unkno' in n: gris.append(g)
ocupado = unary_union(occ).difference(unary_union(lib)).intersection(ukr)
gris = unary_union(gris).intersection(ukr).difference(ocupado)
print('Ucrania', round(km2(ukr)), 'ocupado', round(km2(ocupado)), f"{100*km2(ocupado)/km2(ukr):.1f}%", 'gris', round(km2(gris)))
escribir(REPO + '/ucrania.geojson', [
    (ocupado, {'faccion': 'rusia', 'nota': 'Territorio ocupado, incluida Crimea, según DeepState (15 dic 2026)'}),
    (gris, {'faccion': 'rusia', 'estado': 'disputada', 'nota': 'Zona gris: control sin confirmar'}),
], tolerancia=0.004, minimo_km2=1)
