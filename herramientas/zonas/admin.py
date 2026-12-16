import json, sys
sys.path.insert(0, '.')
from shapely.geometry import shape
from shapely.ops import unary_union
from zonas_lib import escribir, km2
from zonas_lib import REPO
_cache = {}

def capa(iso, nivel):
    k = (iso, nivel)
    if k not in _cache:
        _cache[k] = [(f['properties']['shapeName'], shape(f['geometry']).buffer(0)) for f in json.load(open(f'z/gb/{iso}-{nivel}.geojson'))['features']]
    return _cache[k]

def pais(iso):
    return unary_union([g for _, g in capa(iso, 'ADM1')]).buffer(0)

def unidades(iso, nivel, nombres, dentro_de=None):
    """Unión de las unidades con esos nombres (exactos). `dentro_de` limita a las que caen en una geometría."""
    nombres = list(nombres)
    sel = [(n, g) for n, g in capa(iso, nivel) if n in nombres and (dentro_de is None or dentro_de.contains(g.representative_point()))]
    falta = set(nombres) - {n for n, _ in sel}
    if falta: raise SystemExit(f'{iso} {nivel}: no existen {sorted(falta)}')
    return unary_union([g for _, g in sel]).buffer(0)

def de_provincia(iso, adm1):
    """Nombres de las unidades ADM2 dentro de una provincia ADM1."""
    p = unidades(iso, 'ADM1', [adm1])
    return [n for n, g in capa(iso, 'ADM2') if p.contains(g.representative_point())]

def ne(nombre, fichero='z/ne_disp.geojson', campo='NAME'):
    return unary_union([shape(f['geometry']).buffer(0) for f in json.load(open(fichero))['features'] if f['properties'][campo] == nombre])

def ne_pais(a3):
    return unary_union([shape(f['geometry']).buffer(0) for f in json.load(open('z/ne10.geojson'))['features'] if f['properties']['ADM0_A3'] == a3])
