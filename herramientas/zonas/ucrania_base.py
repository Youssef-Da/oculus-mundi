"""Base fija para ucrania.py: el contorno de Ucrania y sus óblasts sobre tierra firme.

Se genera una vez a partir de las descargas (z/gb/UKR-ADM1.geojson y Natural Earth) y se guarda en
fijos/ucrania-base.geojson, que sí va al repositorio: así ucrania.py puede ejecutarse en GitHub Actions
solo con el mapa del día de DeepState.
    .venv/bin/python ucrania_base.py
"""
import json, os, sys
sys.path.insert(0, '.')
from shapely.geometry import mapping, shape
from shapely.ops import unary_union
from admin import ne, ne_pais
from zonas_lib import redondear

NOMBRES = {
    'Autonomous Republic of Crimea': ('crimea', 'Crimea y Sebastopol'), 'Donetsk Oblast': ('donetsk', 'Óblast de Donetsk'),
    'Luhansk Oblast': ('luhansk', 'Óblast de Luhansk'), 'Zaporizhia Oblast': ('zaporiyia', 'Óblast de Zaporiyia'), 'Kherson Oblast': ('jerson', 'Óblast de Jersón'),
    'Kharkiv Oblast': ('jarkov', 'Óblast de Járkov'), 'Dnipropetrovsk Oblast': ('dnipropetrovsk', 'Óblast de Dnipropetrovsk'), 'Sumy Oblast': ('sumy', 'Óblast de Sumy'),
    'Mykolaiv Oblast': ('mykolaiv', 'Óblast de Mykolaiv'), 'Chernihiv Oblast': ('chernihiv', 'Óblast de Chernihiv'),
}

oblasts = [(f['properties']['shapeName'], shape(f['geometry']).buffer(0)) for f in json.load(open('z/gb/UKR-ADM1.geojson'))['features']]
ukr = unary_union([g for _, g in oblasts]).buffer(0)
# Los óblasts de geoBoundaries incluyen mar; los porcentajes se miden sobre tierra (Natural Earth).
tierra = unary_union([ne_pais('UKR'), ne('Crimea')]).buffer(0.01)
crimea_sev = unary_union([g for n, g in oblasts if n in ('Autonomous Republic of Crimea', 'Sevastopol')])
oblasts = [(n, g) for n, g in oblasts if n not in ('Autonomous Republic of Crimea', 'Sevastopol')] + [('Autonomous Republic of Crimea', crimea_sev)]


def feature(g, props):
    m = mapping(g.simplify(0.0005, preserve_topology=True).buffer(0))
    return {'type': 'Feature', 'properties': props, 'geometry': {'type': m['type'], 'coordinates': redondear(json.loads(json.dumps(m['coordinates'])), 5)}}


feats = [feature(ukr, {'id': 'ucrania'})]
for nombre, g in oblasts:
    if nombre not in NOMBRES: continue  # solo los óblasts que tocan el frente o la frontera rusa
    id_, es = NOMBRES[nombre]
    feats.append(feature(g.intersection(tierra), {'id': id_, 'nombre': es}))
os.makedirs('fijos', exist_ok=True)
json.dump({'type': 'FeatureCollection', 'features': feats}, open('fijos/ucrania-base.geojson', 'w'), ensure_ascii=False, separators=(',', ':'))
print('fijos/ucrania-base.geojson', os.path.getsize('fijos/ucrania-base.geojson') // 1024, 'KB')
