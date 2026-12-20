"""Zonas de control: RD Congo (por territorios, ADM2; Uvira y Walikale se parten por latitud y longitud)."""
from admin import *
from shapely.geometry import box

kivus = unidades('COD', 'ADM1', ['North Kivu', 'South Kivu']).buffer(0.01)
T = lambda ns: unidades('COD', 'ADM2', ns, dentro_de=kivus)
m23 = T(['Goma', 'Nyiragongo', 'Rutshuru', 'Masisi', 'Kalehe', 'Kabare', 'Bukavu', 'Walungu', 'Idjwi'])
# Llanura del Ruzizi al norte de Luberizi: Luvungi y Lemera, tomadas a finales de noviembre de 2026.
uvira = T(['Uvira']).difference(m23)
ruzizi_norte = uvira.intersection(box(28.7, -2.95, 29.4, -2.7))
# Este de Walikale, junto a Masisi (RP1030 y grupo de Nyamaboko).
walikale_este = T(['Walikale']).intersection(box(28.35, -2.1, 29.1, -0.1)).difference(m23)
print('RD Congo'); escribir(f'{REPO}/rdcongo.geojson', [
    (m23, {'faccion': 'm23', 'nota': 'Goma, Bukavu, Rutshuru, Masisi, Nyiragongo, Kalehe, Kabare, Walungu e Idjwi'}),
    (ruzizi_norte, {'faccion': 'm23', 'nota': 'Norte de la llanura del Ruzizi: Luvungi y Lemera, tomadas por el FRN el 30 nov–1 dic 2026'}),
    (unary_union([uvira.difference(ruzizi_norte), T(['Mwenga'])]), {'faccion': 'm23', 'estado': 'disputada', 'nota': 'Uvira y Mwenga: Luberizi y Bwegera en disputa; el Ejército y los wazalendo resisten en Sange, a 38 km de Uvira'}),
    (walikale_este, {'faccion': 'm23', 'estado': 'disputada', 'nota': 'Este de Walikale: el M23 reforzó posiciones en 2026 y combate en la RP1030, en el límite con Masisi'}),
    (T(['Lubero']), {'faccion': 'm23', 'estado': 'disputada', 'nota': 'Lubero: el M23 reforzó el sur del territorio en 2026 (Kanyabayonga, Kirumba)'}),
    (unidades('COD', 'ADM2', ['Beni', 'Oïcha', 'Irumu', 'Mambasa']), {'faccion': 'adf', 'estado': 'disputada', 'nota': 'Beni, Irumu y Mambasa: masacres de las ADF'}),
    (unidades('COD', 'ADM2', ['Djugu']), {'faccion': 'codeco', 'estado': 'disputada', 'nota': 'Djugu, en Ituri'}),
], tolerancia=0.003)
