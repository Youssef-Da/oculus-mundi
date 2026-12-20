"""Zonas de control: Líbano (diciembre de 2026)."""
from admin import *
from shapely.geometry import Polygon, Point

lbn = pais('LBN')
golan = unary_union([ne('Golan Heights'), ne('UNDOF Zone'), ne('Shebaa Farms')])
israel_norte = unary_union([ne_pais('ISR'), golan])

# La «Línea Amarilla» israelí (desde abril de 2026), de oeste a este. No hay un trazado público fiable:
# se dibuja pasando entre los pueblos que las fuentes sitúan dentro (Mansouri en parte, Zibqin, Hadatha,
# Baraachit, Kfar Kila, Taybeh, Khiam, Kfar Hamam, Kfarchouba) y los que quedan justo fuera (Siddiqine,
# Haris, Aita al-Jabal, Tebnin, Froun, Deir Mimas, Qlayaa, Marjayún, Dibbin).
# Al Jazeera (14 oct 2026), The National (28 abr y 2 sep 2026), Noon Post (30 abr 2026).
linea = [
    (35.150, 33.174), (35.195, 33.174), (35.235, 33.176), (35.275, 33.173), (35.310, 33.178),
    (35.350, 33.174), (35.385, 33.171), (35.400, 33.168), (35.420, 33.172), (35.445, 33.187),
    (35.455, 33.215), (35.470, 33.255), (35.495, 33.275), (35.520, 33.282), (35.537, 33.290),
    (35.552, 33.296), (35.566, 33.315), (35.590, 33.338), (35.612, 33.348), (35.645, 33.352),
    (35.680, 33.355), (35.705, 33.348), (35.730, 33.345), (35.760, 33.335), (35.900, 33.300),
]
sur_de_la_linea = Polygon(linea + [(35.95, 32.9), (35.0, 32.9), (35.0, 33.174)])
ocupada = lbn.intersection(sur_de_la_linea).difference(israel_norte)
# Cresta de Beaufort (castillo de Arnoun y Yohmor al-Shqif), al norte del Litani: tomada por el ejército
# israelí (Middle East Eye, 11 jun 2026), con demoliciones en Yohmor (The National, 24 ago 2026).
beaufort = Point(35.524, 33.321).buffer(0.017).union(Point(35.532, 33.324).buffer(0.012)).intersection(lbn)

# Al sur del río Zahrani: zona que Israel declaró «de combate» en junio de 2026, con órdenes de
# desplazamiento y bombardeos casi diarios (Nabatieh, Zawtar, Mansouri, Tiro, Bint Jbeil).
zahrani = [(35.30, 33.505), (35.36, 33.485), (35.42, 33.455), (35.46, 33.440), (35.52, 33.440), (35.62, 33.450), (36.2, 33.45), (36.2, 32.9), (35.0, 32.9), (35.0, 33.505)]
sur = unary_union([
    unidades('LBN', 'ADM2', ['Sour', 'Bent Jbail', 'Marjaayoun', 'Hasbaya', 'Nabatiye']),
    unidades('LBN', 'ADM2', ['Saida', 'Jezzine']).intersection(Polygon(zahrani)),
]).intersection(lbn)

print('Líbano'); escribir(f'{REPO}/libano.geojson', [
    (ocupada, {'faccion': 'israel', 'nota': 'Tras la «Línea Amarilla»: unas 55 localidades de Naqura y Al-Bayada a Khiam y Kfarchouba, de 6 a 10 km de fondo, con unos 60 pueblos arrasados y sin regreso posible para unos 200.000 vecinos'}),
    (beaufort, {'faccion': 'israel', 'nota': 'Cresta de Beaufort (Arnoun y Yohmor al-Shqif), al norte del Litani'}),
    (sur.difference(ocupada).difference(beaufort), {'faccion': 'bombardeos', 'estado': 'disputada', 'nota': 'Al sur del Zahrani: Tiro, Bint Jbeil, Marjayún, Hasbaya, Nabatieh y el sur de Sidón y Jezzine, con incursiones más allá de la línea (Haris, Aita al-Jabal, Mansouri)'}),
], tolerancia=0.001)
