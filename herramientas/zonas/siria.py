"""Zonas de control: Siria (diciembre de 2026)."""
from admin import *
from shapely.geometry import Point

syr = pais('SYR')
golan67 = ne('Golan Heights')
undof = ne('UNDOF Zone').intersection(syr).difference(golan67)
nahiyas = lambda ns: unidades('SYR', 'ADM3', ns)

# Ocupación israelí desde diciembre de 2024: la zona de separación de 1974 (UNDOF), la vertiente siria del
# Hermón y una red de unos 9-11 puestos (Al Jazeera, feb 2026; Middle East Eye, 11 jun 2026; ACLED).
hermon = Point(35.862, 33.405).buffer(0.05).intersection(syr).difference(golan67)
puestos = {  # coordenadas de OpenStreetMap (Nominatim) de cada colina o pueblo
    'Hader (Tal al-Ahmar)': (35.847, 33.296),
    'Jubata al-Khashab': (35.834, 33.226),
    'Tal al-Ahmar (Khan Arnaba)': (35.880, 33.214),
    'Al-Hamidiyah': (35.848, 33.156),
    'Quneitra': (35.823, 33.124),
    'Tal Kudna': (35.884, 32.997),
    'Al-Jazira, sobre el Yarmuk y el Ruqqad (Maariya)': (35.805, 32.760),
    'Jamla': (35.852, 32.806),
}
bases = unary_union([Point(*p).buffer(0.016) for p in puestos.values()]).intersection(syr).difference(golan67)
ocupada = unary_union([undof, hermon, bases])
# Zona de incursiones, controles y detenciones casi diarios, hasta unos 12 km de la línea de 1974:
# Khan Arnaba, Quneitra, Al-Rafid, Kudna, Beit Jinn, Nawa, la cuenca del Yarmuk (Maariya, Jamla, Abidin).
incursiones = nahiyas(['Quneitra', 'Khan Arnaba', 'Al-Khashniyyeh', 'Fiq', 'Masaada', 'Al-Butayhah', 'Ash-Shajara', 'Bait Jan', 'Nawa', 'Jasim'])
incursiones = incursiones.intersection(golan67.union(undof).buffer(0.11)).intersection(syr).difference(golan67).difference(ocupada)

suwayda = unidades('SYR', 'ADM1', ['As-Sweida'])
# Campiña oeste y noroeste de Suwayda, junto a Daraa: fuerzas de seguridad del Gobierno, con choques con la
# «Guardia Nacional» (Rima Hazem, Al-Mansoura, Al-Mazraa, Al-Majdal). Enab Baladi, dic 2026; EUAA.
suwayda_oeste = unidades('SYR', 'ADM3', ["Mazra'a", 'Ariqa'], dentro_de=suwayda.buffer(0.01))
guardia = suwayda.difference(suwayda_oeste)
# Distritos de mayoría kurda donde, tras la disolución de las FDS (agosto de 2026), la seguridad y la
# administración local siguen en manos de antiguos cuadros de las FDS y la Asayish, en integración en el Estado.
kurdos = unidades('SYR', 'ADM2', ['Ain Al Arab', 'Quamishli', 'Al-Malikeyyeh'])
print('Siria'); escribir(f'{REPO}/siria.geojson', [
    (syr.difference(golan67).difference(ocupada).difference(incursiones).difference(suwayda).difference(kurdos), {'faccion': 'gobierno'}),
    (kurdos, {'faccion': 'kurdos', 'nota': 'Kobani (Ain al-Arab), Qamishli y Al-Malikiyah (Derik): soberanía de Damasco, seguridad local de antiguos cuadros de las FDS en integración'}),
    (guardia, {'faccion': 'suwayda', 'nota': 'Ciudad de Suwayda, Shahba, Salkhad y el este de la provincia: «Guardia Nacional» del jeque Hikmat al-Hijri'}),
    (suwayda_oeste, {'faccion': 'gobierno', 'estado': 'disputada', 'nota': 'Campiña oeste y noroeste de Suwayda (Al-Mazraa, Rima Hazem, Al-Mansoura, Al-Majdal): fuerzas del Gobierno, frente con la Guardia Nacional'}),
    (golan67, {'faccion': 'israel', 'nota': 'Altos del Golán, ocupados desde 1967 (anexión no reconocida)'}),
    (ocupada, {'faccion': 'israel', 'nota': 'Ocupados desde diciembre de 2024: la zona de separación de 1974, la cumbre y la vertiente siria del Hermón y los puestos de ' + ', '.join(puestos)}),
    (incursiones, {'faccion': 'israel', 'estado': 'disputada', 'nota': 'Incursiones, controles y detenciones casi diarios: Khan Arnaba, Quneitra, Al-Rafid, Kudna, Beit Jinn, Nawa y la cuenca del Yarmuk (Maariya, Jamla, Abidin)'}),
], tolerancia=0.002)
