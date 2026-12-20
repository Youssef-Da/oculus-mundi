"""Zonas de control: Myanmar (diciembre de 2026).

Fuentes: Myanmar Now y DVB (Falam, retomada el 25 abr 2026); Irrawaddy y AP (Tonzang y Mawtaung, mayo de 2026);
The Star, 16 dic 2026 (Kanpetlet); BNI (Demoso); Irrawaddy (Bhamo, Hpakant, Tsawlaw); Al Jazeera, 30 ago 2026 (treguas
del MNDAA y el TNLA mediadas por China); DMG (Kyaukphyu); Wikipedia (zonas autoadministradas Wa, Kokang y Ta'ang).
"""
from admin import *
from shapely.geometry import box

T = lambda ns: unidades('MMR', 'ADM3', ns)
# Chin: la junta retomó el norte en 2026 (Falam, Tonzang, Thantlang, Tedim disputada) y Kanpetlet el 15 de diciembre.
chin_junta = ['Hakha', 'Falam', 'Tonzang', 'Thantlang', 'Kanpetlet']
chin_res = ['Matupi', 'Mindat']
# Karenni: la junta retomó Demoso antes de las elecciones de diciembre de 2025 y conserva Loikaw.
kayah_res = ['Hpruso', 'Shadaw', 'Bawlake', 'Hpasawng', 'Mese']
karen = ['Hpa-An', 'Hlaingbwe', 'Hpapun', 'Thandaunggyi', 'Myawaddy', 'Kawkareik', 'Kyainseikgyi']
rakhine_aa = ['Ramree', 'Toungup', 'Thandwe', 'Gwa', 'Buthidaung', 'Myebon', 'Ann', 'Pauktaw', 'Rathedaung', 'Minbya', 'Kyauktaw', 'Mrauk-U', 'Ponnagyun', 'Maungdaw', 'Paletwa']
kachin = [n for n, g in capa('MMR', 'ADM3') if unidades('MMR', 'ADM1', ['Kachin']).contains(g.representative_point())]
sagaing = [n for n, g in capa('MMR', 'ADM3') if unidades('MMR', 'ADM1', ['Saigang']).contains(g.representative_point())
           and n not in chin_junta + chin_res + ['Tedim', 'Paletwa', 'Lahe', 'Nanyun']]
# Zonas con tregua: región Wa (UWSA), Kokang (MNDAA), zona ta'ang (TNLA) y Mongla (NDAA).
wa = ['Hopang', 'Mongmao', 'Pangwaun', 'Pangsang', 'Narphan', 'Matman']
tregua = wa + ['Laukkaing', 'Konkyan', 'Namhsan', 'Manton', 'Mongla']
print('Myanmar'); escribir(f'{REPO}/myanmar.geojson', [
    (T(rakhine_aa), {'faccion': 'aa', 'nota': '14 de los 17 municipios de Rakáin y Paletwa; la junta conserva Sittwe, Manaung y Kyaukphyu, cercada por el AA'}),
    (T(kachin), {'faccion': 'kia', 'estado': 'disputada', 'nota': 'Kachin: el KIA domina el campo y la frontera china; la junta conserva Myitkyina y lanza ofensivas sobre Bhamo, Hpakant y Tsawlaw'}),
    (T(sagaing), {'faccion': 'resistencia', 'estado': 'disputada', 'nota': 'Sagaing: las Fuerzas de Defensa del Pueblo dominan el campo; la junta conserva Monywa, Sagaing, Shwebo y las carreteras'}),
    (T(chin_res), {'faccion': 'resistencia', 'estado': 'disputada', 'nota': 'Sur de Chin: Mindat y Matupi, en manos de las fuerzas chin y el AA'}),
    (T(['Tedim']), {'faccion': 'resistencia', 'estado': 'disputada', 'nota': 'Tedim: disputada; la junta retomó en 2026 Falam (abril), Tonzang (mayo) y Kanpetlet (diciembre)'}),
    (T(karen), {'faccion': 'resistencia', 'estado': 'disputada', 'nota': 'Estado Karen: KNU y fuerzas aliadas en Hpapun, Hlaingbwe, Kawkareik y la frontera tailandesa'}),
    (T(kayah_res), {'faccion': 'resistencia', 'estado': 'disputada', 'nota': 'Karenni: Hpruso, Shadaw, Mese, Bawlake y Hpasawng; la junta retomó Demoso y conserva Loikaw'}),
    (T(tregua), {'faccion': 'tregua', 'nota': 'Región Wa (UWSA), Kokang (MNDAA, Laukkai), zona ta\'ang (TNLA, Namhsan y Manton) y Mongla (NDAA): grupos con alto el fuego con la junta; los del MNDAA y el TNLA, mediados por China en 2025'}),
], tolerancia=0.007, minimo_km2=5)
