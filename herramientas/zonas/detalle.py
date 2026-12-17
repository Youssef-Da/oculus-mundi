"""Escribe public/data/detalle/<conflicto>.json: zona por zona, con cifra calculada, encuadre y texto de textos/<conflicto>.json."""
import json, os
from pathlib import Path

DESTINO = Path(__file__).resolve().parents[2] / 'public' / 'data' / 'detalle'


def escribir_detalle(conflicto, filas):
    """filas: dicts con id, nombre, cifra, orden (menor primero) y geom (shapely)."""
    textos_f = Path(__file__).parent / 'textos' / f'{conflicto}.json'
    textos = {t['id']: t for t in json.load(open(textos_f))} if textos_f.exists() else {}
    os.makedirs(DESTINO, exist_ok=True)
    salida = []
    for f in sorted(filas, key=lambda f: f['orden']):
        o, s, e, n = f['geom'].bounds
        # Una fila puede traer su propio texto (calculado); si no, sale de textos/<conflicto>.json.
        t = {'texto': f['texto'], 'fuentes': f.get('fuentes', [])} if 'texto' in f else textos.get(f['id'], {})
        if not t: print('  sin texto:', f['id'])
        fila = {'id': f['id'], 'nombre': f['nombre'], 'cifra': f['cifra'], 'encuadre': [round(o, 3), round(s, 3), round(e, 3), round(n, 3)],
                'texto': t.get('texto', ''), 'fuentes': t.get('fuentes', [])}
        if f.get('cambios'): fila['cambios'] = f['cambios']
        salida.append(fila)
    with open(DESTINO / f'{conflicto}.json', 'w') as fh:
        json.dump(salida, fh, ensure_ascii=False, indent=1)
    for f in salida: print(f"  {f['nombre']}: {f['cifra']}")
