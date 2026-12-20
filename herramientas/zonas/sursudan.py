"""Zonas de control: Sudán del Sur."""
from admin import *
from shapely.geometry import box

S = lambda ns: unidades('SSD', 'ADM2', ns)
print('Sudán del Sur'); escribir(f'{REPO}/sursudan.geojson', [
    (S(['Akobo', 'Nyirol', 'Uror', 'Ayod', 'Fangak', 'Canal/Pigi']), {'faccion': 'io', 'estado': 'disputada', 'nota': 'Norte y centro de Jonglei: Akobo, Waat (Nyirol), Yuai (Uror), Ayod y Fangak; Akobo y Yuai han cambiado de manos varias veces en 2026'}),
    (S(['Luakpiny/Nasir', 'Ulang', 'Longochuk', 'Maiwut']), {'faccion': 'io', 'estado': 'disputada', 'nota': 'Este del Alto Nilo: Nasir, Ulang, Longochuk y Maiwut'}),
    (S(['Morobo', 'Kajo-keji']), {'faccion': 'io', 'estado': 'disputada', 'nota': 'Morobo y Kajo-Keji, en la frontera con Uganda'}),
    (S(['Yei', 'Lainya']), {'faccion': 'nas', 'estado': 'disputada', 'nota': 'Yei y Lainya, en Ecuatoria Central'}),
], tolerancia=0.004, minimo_km2=5)
