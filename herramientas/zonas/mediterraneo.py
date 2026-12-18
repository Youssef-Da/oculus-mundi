from admin import *

# ---------- Líbano ----------
lbn = pais('LBN')
golan = unary_union([ne('Golan Heights'), ne('UNDOF Zone'), ne('Shebaa Farms')])
israel_norte = unary_union([ne_pais('ISR'), golan])
# Franja ocupada «de unos 10 km» de Naqura a Kfarchuba: 10 km desde la frontera sur.
ocup_lbn = lbn.intersection(israel_norte.buffer(0.095)).difference(israel_norte)
sur = unidades('LBN', 'ADM2', ['Sour', 'Bent Jbail', 'Marjaayoun', 'Hasbaya', 'Nabatiye'])
print('Líbano'); escribir(f'{REPO}/libano.geojson', [
    (ocup_lbn, {'faccion': 'israel', 'nota': 'Franja ocupada de Naqura a Kfarchuba, unos 10 km desde la frontera'}),
    (sur.difference(ocup_lbn), {'faccion': 'bombardeos', 'estado': 'disputada', 'nota': 'Distritos de Tiro, Bint Jbeil, Marjayún, Hasbaya y Nabatieh'}),
], tolerancia=0.002)

# ---------- Siria ----------
syr = pais('SYR')
golan67 = ne('Golan Heights').union(ne('UNDOF Zone'))
quneitra_hermon = unidades('SYR', 'ADM2', ['Quneitra', 'Al Fiq', 'Qatana'])
ocup_2024 = syr.intersection(quneitra_hermon).intersection(golan67.buffer(0.06)).difference(golan67)
suwayda = unidades('SYR', 'ADM1', ['As-Sweida'])
# Distritos de mayoría kurda donde, tras la disolución de las FDS (agosto de 2026), la seguridad y la
# administración local siguen en manos de antiguos cuadros de las FDS y la Asayish, en integración en el Estado.
kurdos = unidades('SYR', 'ADM2', ['Ain Al Arab', 'Quamishli', 'Al-Malikeyyeh'])
print('Siria'); escribir(f'{REPO}/siria.geojson', [
    (syr.difference(golan67).difference(ocup_2024).difference(suwayda).difference(kurdos), {'faccion': 'gobierno'}),
    (kurdos, {'faccion': 'kurdos', 'nota': 'Kobani (Ain al-Arab), Qamishli y Al-Malikiyah (Derik): soberanía de Damasco, seguridad local de antiguos cuadros de las FDS en integración'}),
    (suwayda, {'faccion': 'suwayda', 'estado': 'disputada', 'nota': 'Gobernación de Suwayda'}),
    (golan67, {'faccion': 'israel', 'nota': 'Altos del Golán, ocupados desde 1967 (anexión no reconocida)'}),
    (ocup_2024, {'faccion': 'israel', 'nota': 'Zona de separación de 1974, monte Hermón y franja de Quneitra, ocupados desde diciembre de 2024'}),
], tolerancia=0.003)

# ---------- Libia ----------
lby = pais('LBY')
gnu = unidades('LBY', 'ADM1', ['An Nuqat al Khams', "Tajura' wa an Nawahi al Arba", 'Az Zawiyah', 'Al Jifarah', 'Al Marqab', 'Misratah', 'Mizdah', 'Ghadamis'])
from shapely.geometry import box
# Solo la franja habitada (Ubari, Murzuq, Qatrun), no el desierto hasta Níger.
fezzan = unidades('LBY', 'ADM1', ['Wadi al Hayaa', 'Murzuq']).intersection(box(9, 24.4, 16.5, 27.5))
print('Libia'); escribir(f'{REPO}/libia.geojson', [
    (gnu, {'faccion': 'gnu', 'nota': 'Trípoli, el noroeste y Misrata'}),
    (lby.difference(gnu).difference(fezzan), {'faccion': 'lna', 'nota': 'Cirenaica, Sirte, Jufra y el sur'}),
    (fezzan, {'faccion': 'fezzan', 'estado': 'disputada', 'nota': 'Ubari, Murzuq y Qatrun'}),
], tolerancia=0.01, minimo_km2=5)

# ---------- Irak ----------
irq = pais('IRQ')
tur = ne_pais('TUR')
kurd = unidades('IRQ', 'ADM1', ['Dohuk', 'Erbil'])
franja = irq.intersection(kurd).intersection(tur.buffer(0.33))
isis = unidades('IRQ', 'ADM2', ['Al-Hawiga', 'Daquq', 'Tooz Khurmato', 'Al-Daur', 'Kifri', 'Al-Khalis'])
print('Irak'); escribir(f'{REPO}/irak.geojson', [
    (franja, {'faccion': 'turquia', 'nota': 'Franja fronteriza de Duhok y Erbil, hasta unos 35 km de Turquía'}),
    (isis, {'faccion': 'isis', 'estado': 'disputada', 'nota': 'Hawija, Daquq, Tuz Jurmatu, Al-Daur, Kifri y Al-Khalis: montes Hamrin y Wadi al-Shay'}),
], tolerancia=0.004)
