"""Zonas de control: Camerún (departamentos ADM2 y, en el Extremo Norte, distritos ADM3)."""
from admin import *
from shapely.geometry import box

C = lambda ns: unidades('CMR', 'ADM2', ns)
def dist(dep, ns):
    """Distritos (arrondissements, ADM3) dentro de un departamento. Los nombres vienen con la codificación de geoBoundaries."""
    return unidades('CMR', 'ADM3', ns, dentro_de=C(dep).buffer(0.01))

iswap = unary_union([dist(['Logone-Et-Chari'], ['Blangoua', 'Darak', 'HilÃ© - Alifa', 'Makary', 'Fotokol'])])
waza = dist(['Logone-Et-Chari'], ['Waza'])
jas = unary_union([dist(['Mayo-Sava'], ['Kolofata', 'Mora', 'TokombÃ©rÃ©']),
                   dist(['Mayo-Tsanaga'], ['Mozogo', 'Koza', 'Mokolo', 'MogodÃ©', 'Bourha', 'SoulÃ¨dÃ©-Roua'])])
print('Camerún'); escribir(f'{REPO}/camerun.geojson', [
    (C(['Bui', 'Boyo', 'Ngo-ketunjia']), {'faccion': 'ambazonia', 'estado': 'disputada', 'nota': 'Bui, Boyo y Ngo-Ketunjia: donde más subieron los incidentes en 2025 (Bui Unity Warriors en Kumbo)'}),
    (C(['Mezam', 'Momo', 'Menchum', 'Donga-Mantung']), {'faccion': 'ambazonia', 'estado': 'disputada', 'nota': 'Mezam (Bamenda), Momo, Menchum y Donga-Mantung: menos incidentes en 2025, pero siguen los ataques'}),
    (C(['Fako', 'Meme', 'Manyu', 'Lebialem', 'Ndian', 'Kupe-Manenguba']), {'faccion': 'ambazonia', 'estado': 'disputada', 'nota': 'Región del Suroeste: Fako (Buea), Meme (Kumba), Manyu, Lebialem, Ndian y Kupe-Manenguba'}),
    (iswap, {'faccion': 'iswap', 'estado': 'disputada', 'nota': 'Orillas del lago Chad: Blangoua, Darak, Hilé-Alifa, Makary y Fotokol'}),
    (waza, {'faccion': 'iswap', 'estado': 'disputada', 'nota': 'Waza: el ISWAP encargó a un mando camerunés abrir una célula junto al parque nacional (ISS, ago 2026)'}),
    (jas, {'faccion': 'jas', 'estado': 'disputada', 'nota': 'Montes Mandara y frontera con Borno: Kolofata, Mora, Tokombéré, Mozogo, Koza, Mokolo, Mogodé y Bourha; unos 1.000 combatientes con mandos cameruneses'}),
], tolerancia=0.003, minimo_km2=2)
