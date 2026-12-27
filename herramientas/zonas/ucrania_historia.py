"""El frente de Ucrania mes a mes desde el 1 de mayo de 2022, con los mapas de DeepState.

Los mapas de abril de 2022 se dejan fuera: DeepState aún los estaba completando (faltaba media zona ocupada de Járkov),
y la subida que mostrarían no fue un avance ruso.

Escribe public/data/frente/ucrania-historia.json: por cada paso, la fecha, los km² ocupados (Crimea y el Donbás de 2014
incluidos), el porcentaje del país y la geometría de lo ocupado desde 2022. Solo baja los meses que faltan en el fichero
y rehace siempre el último paso, que es el mapa del día. ucrania.py lo ejecuta en cada actualización.
    .venv/bin/python ucrania_historia.py            # completa los meses que falten
    .venv/bin/python ucrania_historia.py --todo     # lo rehace entero (56 mapas, unos 30 MB)
"""
import json, os, sys
from pathlib import Path
AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
from shapely.geometry import mapping
from deepstate import SUPERFICIE_UCRANIA, base, capas, cargar, control, mapa_en
from zonas_lib import km2, limpiar, redondear

DESTINO = AQUI.parents[1] / 'public' / 'data' / 'frente' / 'ucrania-historia.json'


def meses(hasta):
    """Los días 1 de cada mes, 'AAAA-MM-01', desde mayo de 2022 hasta <hasta>."""
    a, m = 2022, 5
    while (dia := f'{a}-{m:02d}-01') <= hasta:
        yield dia
        a, m = (a + 1, 1) if m == 12 else (a, m + 1)


def actualizar(ultimo, ahora, historial, todo=False):
    ukr, _ = base()
    crimea, ordlo, _, _ = control(ultimo['map']['features'], ukr)
    # Los mapas de 2022 no traen Crimea ni el Donbás de 2014 con el mismo trazo: se usa el actual, que no ha cambiado.
    fijo = crimea.union(ordlo)

    def paso(fecha, features):
        c = capas(features, ukr)
        desde_2022 = c['ocupado'].difference(c['liberado']).difference(fijo)
        total = km2(desde_2022) + km2(fijo)
        g = mapping(limpiar(desde_2022, 0.003, 1))
        g = {'type': g['type'], 'coordinates': redondear(json.loads(json.dumps(g['coordinates'])), 3)}
        return {'fecha': fecha, 'km2': round(total), 'pct': round(100 * total / SUPERFICIE_UCRANIA, 1), 'geometria': g}

    hoy = ahora.strftime('%Y-%m-%d')
    previos = {} if todo or not DESTINO.exists() else {p['fecha']: {k: v for k, v in p.items() if k != 'hito'} for p in json.load(open(DESTINO))['pasos']}
    pasos = {f: previos.get(f) or paso(f, mapa_en(historial, f'{f}T23:59:59')[1]) for f in meses(hoy)}
    pasos[hoy] = paso(hoy, ultimo['map']['features'])
    # Cada hito acompaña al primer mapa posterior a su fecha.
    for h in json.load(open(AQUI / 'textos' / 'ucrania-hitos.json')):
        f = min((k for k in pasos if k >= h['fecha']), default=None)
        if f: pasos[f] = {**pasos[f], 'hito': h}
    os.makedirs(DESTINO.parent, exist_ok=True)
    with open(DESTINO, 'w') as fh:
        json.dump({'fuente': 'DeepState', 'url': 'https://deepstatemap.live/', 'pasos': [pasos[k] for k in sorted(pasos)]}, fh, ensure_ascii=False, separators=(',', ':'))
    print('  ->', DESTINO.name, len(pasos), 'pasos,', os.path.getsize(DESTINO) // 1024, 'KB')


if __name__ == '__main__':
    os.chdir(AQUI)
    actualizar(*cargar('--descargar' in sys.argv), todo='--todo' in sys.argv)
