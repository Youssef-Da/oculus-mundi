"""Sáhara Occidental: el muro marroquí (OpenStreetMap) parte el territorio en la parte controlada por Marruecos y la controlada por el Frente Polisario."""
import json, sys
sys.path.insert(0, '.')
from shapely.geometry import shape, LineString, Point, box
from shapely.ops import unary_union, polygonize
from zonas_lib import REPO, escribir, km2

ne = json.load(open('z/ne10.geojson'))
pais = lambda a3: next(shape(f['geometry']) for f in ne['features'] if f['properties']['ADM0_A3'] == a3)
# Natural Earth sigue el criterio de facto y mete la parte controlada por Marruecos dentro de Marruecos; la frontera
# internacional del Sáhara Occidental con Marruecos es el paralelo 27º40' N.
sah = unary_union([pais('SAH'), pais('MAR')]).intersection(box(-20, 20, -8, 27 + 40 / 60)).buffer(0)
sah = max(getattr(sah, 'geoms', [sah]), key=lambda g: g.area)

muro = unary_union([LineString([(p['lon'], p['lat']) for p in e['geometry']])
                    for e in json.load(open('z/berm.json'))['elements'] if len(e['geometry']) > 1])
piezas = [p for p in polygonize(unary_union([sah.boundary, muro.intersection(sah.buffer(0.05))]))
          if sah.buffer(1e-6).contains(p.representative_point())]

# Localidades de comprobación a cada lado del muro.
polisario_pts = {'Tifariti': (-10.567, 26.158), 'Bir Lehlu': (-9.573, 26.353), 'Mehaires': (-9.012, 26.91), 'Mijek': (-12.83, 23.46)}
marruecos_pts = {'El Aaiún': (-13.20, 27.15), 'Smara': (-11.67, 26.74), 'Dajla': (-15.94, 23.70), 'Auserd': (-14.33, 22.56), 'Guerguerat': (-16.95, 21.37)}
polisario = unary_union([p for p in piezas if any(p.contains(Point(xy)) for xy in polisario_pts.values())])
marruecos = sah.difference(polisario)
assert all(polisario.contains(Point(xy)) for xy in polisario_pts.values())
assert all(marruecos.contains(Point(xy)) for xy in marruecos_pts.values())
print(f'Sáhara Occidental: {km2(sah):,.0f} km², controlado por Marruecos {100 * km2(marruecos) / km2(sah):.1f} %')
escribir(REPO + '/sahara.geojson', [
    (marruecos, {'faccion': 'marruecos', 'nota': 'Al oeste del muro: El Aaiún, Smara, Dajla, Auserd y Guerguerat'}),
    (polisario, {'faccion': 'polisario', 'nota': 'Al este del muro: Tifariti, Bir Lehlu, Mehaires y Mijek'}),
], tolerancia=0.004)
