"""Zonas de control: Irak (diciembre de 2026)."""
from admin import *
from shapely.geometry import Point

irq = pais('IRQ')
tur = ne_pais('TUR')
# Más de un centenar de bases y puestos turcos en el norte del Kurdistán (FDD, 7 oct 2026): sobre todo en los
# distritos de Zakho y Amadiya (Duhok), más hondo, y en Barzan (Zibar) y Soran/Sidakan (Rawanduz, Erbil).
duhok = unidades('IRQ', 'ADM2', ['Zakho', 'Al-Amadiya']).intersection(tur.buffer(0.33))
erbil = unidades('IRQ', 'ADM2', ['Al-Zibar', 'Rawanduz']).intersection(tur.buffer(0.2))
franja = irq.intersection(duhok.union(erbil))
# Base de Bashiqa (Zilkan), al nordeste de Mosul: Ankara aceptó traspasarla a Bagdad de forma gradual,
# en principio antes de fin de año (Al Jazeera y AP, 24 sep 2026).
bashiqa = Point(43.346, 36.457).buffer(0.03).intersection(irq)
# Restos del Estado Islámico: montes Hamrin, Wadi al-Shay y el valle de Hawija,
# con ataques esporádicos en Kirkuk tras la salida de la coalición (Shafaq News, oct 2026).
isis = unidades('IRQ', 'ADM2', ['Al-Hawiga', 'Daquq', 'Tooz Khurmato', 'Al-Daur', 'Kifri', 'Al-Khalis'])
print('Irak'); escribir(f'{REPO}/irak.geojson', [
    (franja, {'faccion': 'turquia', 'nota': 'Bases y puestos turcos en Zakho, Amadiya y la zona de Metina, Barzan y Sidakan, hasta unos 35 km de Turquía en Duhok y 20 km en Erbil'}),
    (bashiqa, {'faccion': 'turquia', 'estado': 'disputada', 'nota': 'Base de Bashiqa (Zilkan), cerca de Mosul: en traspaso gradual a Irak desde septiembre de 2026'}),
    (isis, {'faccion': 'isis', 'estado': 'disputada', 'nota': 'Hawija, Daquq, Tuz Jurmatu, Al-Daur, Kifri y Al-Khalis: montes Hamrin y Wadi al-Shay'}),
], tolerancia=0.003)
