"""Utilidades para generar las zonas de control de Oculus Mundi a partir de geometría real."""
import json
from pathlib import Path

# Carpeta de las zonas del repositorio y carpeta de las descargas (ignorada por git).
REPO = str(Path(__file__).resolve().parents[2] / 'public' / 'data' / 'zones')
from shapely import transform as _tr
from shapely.geometry import mapping, shape, MultiPolygon, Polygon
from shapely.ops import unary_union
from pyproj import Transformer

_A = Transformer.from_crs(4326, 6933, always_xy=True)


def km2(g):
    return _tr(g, lambda xy: __import__('numpy').column_stack(_A.transform(xy[:, 0], xy[:, 1]))).area / 1e6


def limpiar(g, tolerancia=0.003, minimo_km2=0.5):
    """Simplifica (grados), quita astillas y devuelve Polygon/MultiPolygon válido."""
    g = g.buffer(0).simplify(tolerancia, preserve_topology=True).buffer(0)
    partes = [p for p in getattr(g, 'geoms', [g]) if isinstance(p, Polygon) and km2(p) >= minimo_km2]
    # Fuera también los huecos menores que el mínimo (los miles de lagos de Canadá).
    partes = [Polygon(p.exterior, [h for h in p.interiors if km2(Polygon(h)) >= minimo_km2]) for p in partes]
    if not partes:
        return None
    return partes[0] if len(partes) == 1 else MultiPolygon(partes)


def redondear(coords, d=4):
    if isinstance(coords[0], (int, float)):
        return [round(coords[0], d), round(coords[1], d)]
    return [redondear(c, d) for c in coords]


def escribir(ruta, zonas, tolerancia=0.003, minimo_km2=0.5):
    """zonas: lista de (geometría, propiedades). Imprime un resumen."""
    feats = []
    for g, props in zonas:
        g2 = limpiar(g, tolerancia, minimo_km2)
        if g2 is None:
            print('  (vacía)', props)
            continue
        m = mapping(g2)
        m = {'type': m['type'], 'coordinates': redondear(json.loads(json.dumps(m['coordinates'])))}
        feats.append({'type': 'Feature', 'properties': props, 'geometry': m})
        n = sum(len(r.coords) for p in getattr(g2, 'geoms', [g2]) for r in [p.exterior, *p.interiors])
        print(f"  {props.get('faccion')}{'/' + props['estado'] if props.get('estado') else ''}: {round(km2(g2)):,} km², {n} vértices  {props.get('nota', '')}")
    with open(ruta, 'w') as f:
        json.dump({'type': 'FeatureCollection', 'features': feats}, f, ensure_ascii=False, separators=(',', ':'))
    import os
    print('  ->', ruta, os.path.getsize(ruta) // 1024, 'KB')
