"""Zonas de control: Libia (diciembre de 2026)."""
from admin import *
from shapely.geometry import LineString, Point

lby = pais('LBY')
# Gobierno de Unidad Nacional: Trípoli, el noroeste, el Jebel Nafusa, Ghadamés y Misrata, hasta la línea
# Sirte-Jufra de 2020. En Zawiya, más de 30 choques entre milicias en 2026 (ACLED; Al Jazeera, 8 may 2026).
gnu = unidades('LBY', 'ADM1', ['An Nuqat al Khams', "Tajura' wa an Nawahi al Arba", 'Al Jifarah', 'Al Marqab', 'Misratah', 'Mizdah', 'Ghadamis'])
zawiya = unidades('LBY', 'ADM1', ['Az Zawiyah'])
# Fuerza de los Revolucionarios del Fezzan: ataques, secuestros y controles temporales, no territorio estable,
# en el eje Qatrun-Tajerhi-Al-Wigh-paso de Toummo hacia Níger, y en Brak al-Shati (Jamestown, nov 2026).
eje = LineString([(14.532, 24.890), (14.268, 24.330), (14.552, 24.194), (14.021, 22.794)]).buffer(0.25)
fezzan = eje.union(Point(14.272, 27.552).buffer(0.12)).intersection(lby)
print('Libia'); escribir(f'{REPO}/libia.geojson', [
    (gnu, {'faccion': 'gnu', 'nota': 'Trípoli, el noroeste, el Jebel Nafusa, Ghadamés y Misrata'}),
    (zawiya, {'faccion': 'gnu', 'estado': 'disputada', 'nota': 'Zawiya y la costa al oeste de Trípoli: choques entre milicias y ataques con drones en 2026'}),
    (lby.difference(gnu).difference(zawiya).difference(fezzan), {'faccion': 'lna', 'nota': 'Cirenaica, Sirte, Jufra, Sabha, Kufra y el sur'}),
    (fezzan, {'faccion': 'fezzan', 'estado': 'disputada', 'nota': 'Ataques de la Fuerza de los Revolucionarios del Fezzan: Qatrun, Tajerhi, base de Al-Wigh, paso de Toummo y Brak al-Shati'}),
], tolerancia=0.01, minimo_km2=5)
