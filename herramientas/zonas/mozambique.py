"""Zonas de control: Mozambique (por distritos, ADM2)."""
from admin import *
from shapely.geometry import box

M = lambda ns: unidades('MOZ', 'ADM2', ns)
print('Mozambique'); escribir(f'{REPO}/mozambique.geojson', [
    (M(['Macomia', 'Mocimboa Da Praia', 'Muidumbe', 'Nangade', 'Quissanga', 'Meluco']), {'faccion': 'ism', 'estado': 'disputada', 'nota': 'Núcleo del ISM: Macomia (bosque de Catupa y costa), Mocímboa da Praia (carreteras R762 y N380), Muidumbe, Nangade (Nkonga y frontera con Tanzania), Quissanga y Meluco'}),
    (M(['Mueda']), {'faccion': 'ism', 'estado': 'disputada', 'nota': 'Mueda: ataques en octubre de 2026'}),
    (M(['Montepuez', 'Balama', 'Namuno', 'Ancuabe', 'Chiure']), {'faccion': 'ism', 'estado': 'disputada', 'nota': 'Sur de Cabo Delgado: desde octubre de 2026 el ISM se desplaza a Montepuez (Nairoto), Balama, Namuno y Ancuabe; Chiúre sufrió incursiones antes'}),
], tolerancia=0.003, minimo_km2=2)
