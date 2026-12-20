"""Zonas de control: Somalia (diciembre de 2026).

Fuentes: Garowe Online, 15 dic 2026 (Awdheegle, Mubaarak y Daarusalaam, en el Bajo Shabelle); AP y Hiiraan Online vía
warhistory.org, 14 dic 2026 (Baidoa, en manos de las fuerzas de Laftagareen); AFP, ago 2026 (Teedaan, Hiiraan);
abr 2026 (Nuur Dugle, Shabelle Medio); Long War Journal y Garowe Online, 2025 (Mahaas, Moqokori, Adan Yabaal).
"""
from admin import *
from shapely.geometry import box

D = lambda ns: unidades('SOM', 'ADM2', ns)
# Feudo de Al Shabab: el valle del Juba Medio (Jilib, su capital de hecho) y Jamaame.
feudo = D(['BUAALE', 'SAKOW', 'SALAGLE', 'JILIB EAST', 'JILIB WEST', 'JAMAAME EAST', 'JAMAAME WEST'])
# Avance de diciembre de 2026 a 50 km de Mogadiscio.
awdheegle = D(['AWDHEEGLE'])
# Centro: lo que Al Shabab recuperó en 2025-2026 tras la ofensiva del Gobierno de 2022-2023.
centro = D(['MAHAS', 'ADEN YABAL', 'ADALE', 'RUNINGOD', 'MAHADAY', 'JALALAQSI', 'BULO BURTI', 'MATABAN', 'EL BUR', 'EL DHERE'])
# Sur rural: distritos donde domina el campo y el Gobierno o los estados conservan algunas ciudades.
sur = D(['AFMADOW', 'BADHADHE', 'HAGAR', 'BURHAKABA', 'DINSOOR', 'QANSAH DHEERE', 'TIYEGLO', 'RABDURE',
         'QORYOLEY', 'SABLALE', 'BRAVA', 'KURTUNWAAREY', 'MARKA', 'AFGOI', 'WANLEWEYNE'])
baidoa = D(['BAIDOA'])
print('Somalia'); escribir(f'{REPO}/somalia.geojson', [
    (feudo, {'faccion': 'shabab', 'nota': 'Juba Medio (Jilib, Bu\'aale, Sakow, Salagle) y Jamaame: feudo de Al Shabab'}),
    (awdheegle, {'faccion': 'shabab', 'estado': 'disputada', 'nota': 'Awdheegle, Mubaarak y Daarusalaam, tomadas en menos de 18 horas el 14-15 de diciembre de 2026 tras la retirada del Ejército a Afgoye'}),
    (centro, {'faccion': 'shabab', 'estado': 'disputada', 'nota': 'Shabelle Medio, Hiran y Galgaduud: Mahaas, Moqokori, Adan Yabaal, Nuur Dugle (abril de 2026) y Teedaan (agosto de 2026), recuperadas por Al Shabab'}),
    (sur, {'faccion': 'shabab', 'estado': 'disputada', 'nota': 'Campo del Bajo Juba, Bay, Bakool y Bajo Shabelle; el Gobierno conserva ciudades como Marka, Afgoye, Qoryoley y Barawe'}),
    (baidoa, {'faccion': 'laftagareen', 'estado': 'disputada', 'nota': 'Baidoa: las fuerzas del expresidente del Suroeste Laftagareen tomaron la ciudad a mediados de diciembre de 2026 tras combates con el Ejército federal; la facción rival de Aadan Madoobe afirma que Al Shabab entró en la ciudad'}),
], tolerancia=0.004)
