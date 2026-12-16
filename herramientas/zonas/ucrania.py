"""Frente de Ucrania desde el último mapa de DeepState: Crimea, Donbás de 2014, lo ocupado desde 2022 y la zona gris.

Además del GeoJSON de zonas escribe public/data/detalle/ucrania.json con lo ocupado en cada óblast;
el texto de cada óblast sale de textos/ucrania.json.
"""
import json, sys
sys.path.insert(0, '.')
from shapely.geometry import shape
from shapely.ops import unary_union
from zonas_lib import REPO, escribir, km2
from detalle import escribir_detalle

d = json.load(open('z/ds.json'))
oblasts = [(f['properties']['shapeName'], shape(f['geometry']).buffer(0)) for f in json.load(open('z/gb/UKR-ADM1.geojson'))['features']]
ukr = unary_union([g for _, g in oblasts]).buffer(0)
occ, crimea, ordlo, lib, gris = [], [], [], [], []
for f in d['map']['features']:
    if f['geometry']['type'] not in ('Polygon', 'MultiPolygon'): continue
    n = f['properties'].get('name', '')
    g = shape({'type': f['geometry']['type'], 'coordinates': json.loads(json.dumps(f['geometry']['coordinates']).replace(',0]', ']'))}).buffer(0)
    if 'territories.crimea' in n or 'Tuzla' in n: crimea.append(g)
    elif 'territories.ordlo' in n: ordlo.append(g)
    elif 'status.occupied' in n: occ.append(g)
    elif 'status.dismissed' in n: lib.append(g)
    elif 'status.unkno' in n: gris.append(g)
liberado = unary_union(lib)
crimea = unary_union(crimea).intersection(ukr)
ordlo = unary_union(ordlo).difference(liberado).intersection(ukr).difference(crimea)
ocupado = unary_union(occ + [crimea, ordlo]).difference(liberado).intersection(ukr)
desde_2022 = ocupado.difference(crimea).difference(ordlo)
gris = unary_union(gris).intersection(ukr).difference(ocupado)
print('Ucrania', round(km2(ukr)), 'ocupado', round(km2(ocupado)), f"{100*km2(ocupado)/km2(ukr):.1f}%", 'gris', round(km2(gris)))
fecha = 'DeepState, 15 dic 2026'
escribir(REPO + '/ucrania.geojson', [
    (crimea, {'faccion': 'crimea', 'nota': f'Crimea y Sebastopol, ocupadas desde 2014 ({fecha})'}),
    (ordlo, {'faccion': 'donbas', 'nota': f'Partes de Donetsk y Luhansk ocupadas desde 2014 ({fecha})'}),
    (desde_2022, {'faccion': 'rusia', 'nota': f'Ocupado desde la invasión de 2022 ({fecha})'}),
    (gris, {'faccion': 'rusia', 'estado': 'disputada', 'nota': 'Zona gris: control sin confirmar'}),
], tolerancia=0.004, minimo_km2=1)

NOMBRES = {
    'Autonomous Republic of Crimea': ('crimea', 'Crimea y Sebastopol'), 'Donetsk Oblast': ('donetsk', 'Óblast de Donetsk'),
    'Luhansk Oblast': ('luhansk', 'Óblast de Luhansk'), 'Zaporizhia Oblast': ('zaporiyia', 'Óblast de Zaporiyia'), 'Kherson Oblast': ('jerson', 'Óblast de Jersón'),
    'Kharkiv Oblast': ('jarkov', 'Óblast de Járkov'), 'Dnipropetrovsk Oblast': ('dnipropetrovsk', 'Óblast de Dnipropetrovsk'), 'Sumy Oblast': ('sumy', 'Óblast de Sumy'),
    'Mykolaiv Oblast': ('mykolaiv', 'Óblast de Mykolaiv'), 'Chernihiv Oblast': ('chernihiv', 'Óblast de Chernihiv'),
}
# Los óblasts de geoBoundaries incluyen mar; el porcentaje se mide sobre tierra (Natural Earth).
from admin import ne, ne_pais
tierra = unary_union([ne_pais('UKR'), ne('Crimea')]).buffer(0.01)
crimea_sev = [g for n, g in oblasts if n in ('Autonomous Republic of Crimea', 'Sevastopol')]
oblasts = [(n, g) for n, g in oblasts if n not in ('Autonomous Republic of Crimea', 'Sevastopol')] + [('Autonomous Republic of Crimea', unary_union(crimea_sev))]
filas = []
for nombre, g in oblasts:
    g = g.intersection(tierra)
    o, z = km2(g.intersection(ocupado)), km2(g.intersection(gris))
    if o < 5 and z < 5: continue
    id_, es = NOMBRES[nombre]
    pct = 100 * o / km2(g)
    pct = min(pct, 100)
    cifra = f'{pct:.0f} % ocupado' if pct >= 1 else ('menos del 1 % ocupado' if o >= 5 else 'zona gris')
    if id_ == 'crimea': cifra = 'ocupada desde 2014'
    filas.append({'id': id_, 'nombre': es, 'cifra': cifra, 'orden': -pct, 'geom': g})
escribir_detalle('ucrania', filas)
