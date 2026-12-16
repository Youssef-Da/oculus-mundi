import json, sys
sys.path.insert(0, '.')
from shapely.geometry import shape
from zonas_lib import km2
from zonas_lib import REPO

def unidades(iso, nivel):
    fc = json.load(open(f'z/gb/{iso}-{nivel}.geojson'))
    return [(f['properties']['shapeName'], shape(f['geometry']).buffer(0)) for f in fc['features']]

def informe(conflicto, iso, nivel, minimo=0.25):
    us = unidades(iso, nivel)
    for i, f in enumerate(json.load(open(f'{REPO}/{conflicto}.geojson'))['features']):
        z = shape(f['geometry']).buffer(0)
        filas = []
        for n, g in us:
            if not g.intersects(z): continue
            frac = g.intersection(z).area / g.area
            if frac >= minimo: filas.append(f'{n}({frac:.0%})')
        print(f"[{i}] {f['properties']}:\n    " + ', '.join(filas))

if __name__ == '__main__':
    informe(sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4]) if len(sys.argv) > 4 else 0.25)
