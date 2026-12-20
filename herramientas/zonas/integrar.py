"""Integra en public/data/conflicts.json las propuestas de herramientas/zonas/propuestas/<id>.json.

Una propuesta trae solo las claves que cambian de un conflicto que ya existe, o la entrada completa de uno nuevo
(entonces se añade al final). Las propuestas integradas se borran.

    python3 herramientas/zonas/integrar.py
"""
import json
from pathlib import Path

AQUI = Path(__file__).resolve().parent
CONFLICTOS = AQUI.parents[1] / 'public' / 'data' / 'conflicts.json'
CLAVES = ['id', 'nombre', 'paises', 'centro', 'encuadre', 'intensidad', 'region', 'tipo', 'terminos', 'resumen', 'facciones',
          'nota_zonas', 'fuentes_zonas', 'zonas_actualizadas']

cs = json.loads(CONFLICTOS.read_text())
por_id = {c['id']: c for c in cs}
for f in sorted((AQUI / 'propuestas').glob('*.json')):
    p = json.loads(f.read_text())
    id_ = p.get('id', f.stem)
    if id_ in por_id:
        por_id[id_].update({k: v for k, v in p.items() if k != 'id'})
        print('actualizado', id_, sorted(k for k in p if k != 'id'))
    else:
        falta = [k for k in CLAVES if k not in p]
        if falta: raise SystemExit(f'{id_}: entrada nueva incompleta, falta {falta}')
        cs.append({k: p[k] for k in CLAVES if k in p} | {k: v for k, v in p.items() if k not in CLAVES})
        print('nuevo', id_)
    f.unlink()
CONFLICTOS.write_text(json.dumps(cs, ensure_ascii=False, indent=2) + '\n')
