"""Zonas de control: Sudán (diciembre de 2026).

Fuentes: Wikipedia, «Kordofan campaign» (ofensiva del Ejército de julio a noviembre de 2026: Bara, Soudari, Gharb Bara,
al-Khuwai; asedios de Dilling y Kadugli rotos en enero y febrero de 2026); Al Jazeera, 14 nov 2026 (al-Khuwai, En Nahud
en manos de las RSF); Wikipedia, «2026 Blue Nile campaign» (sur del Nilo Azul, Baw); Wikipedia, «Sudan Liberation
Movement/Army» (zona del SLM/A de al-Nur en Tawila y Jebel Marra).
"""
from admin import *
from shapely.geometry import box

# Abyei: disputado con Sudán del Sur y administrado por la ONU (UNISFA); no es de ningún bando.
abyei = unidades('SDN', 'ADM1', ['Abyei PCA'])
sdn = pais('SDN').difference(abyei)
prov = lambda p: unidades('SDN', 'ADM1', [p]).buffer(0.01)
D = lambda p, ns: unidades('SDN', 'ADM2', ns, dentro_de=prov(p))

darfur = unidades('SDN', 'ADM1', ['Central Darfur', 'East Darfur', 'North Darfur', 'South Darfur', 'West Darfur'])
wk = unidades('SDN', 'ADM1', ['West Kordofan']).difference(abyei)

# SLM/A de Abdel Wahid al-Nur: Tawila y el corazón de Jebel Marra.
slm = unary_union([D('North Darfur', ['Tawila']), D('Central Darfur', ['Shamal Jabal Marrah', 'Wasat Jabal Marrah'])])

# Kordofán Occidental: el Ejército tomó al-Khuwai en noviembre de 2026 y avanza desde Abu Zabad.
wk_saf = D('West Kordofan', ['Al Khiwai', 'Abu Zabad'])
# Kordofán Norte: el Ejército retomó Bara (julio), Soudari (25 sep) y la sede de Gharb Bara (3 oct); quedan RSF en el desierto.
nk_frente = D('North Kordofan', ['Soudari', 'Gharb Bara'])
# Kordofán Sur.
nuba = D('South Kordofan', ['Heiban', 'Um Durein', 'Al Buram'])
sk_frente = D('South Kordofan', ['Kadugli', 'Dilling', 'Habila - SK', 'Ar Reif Ash Shargi', 'Al Quoz'])
# Nilo Azul.
nilo_sur = D('Blue Nile', ['Al Kurmuk', 'Geisan'])
baw = D('Blue Nile', ['Baw'])

rsf = unary_union([darfur, wk]).difference(slm).difference(wk_saf).difference(abyei)
disputa = unary_union([rsf, slm, wk_saf, nk_frente, nuba, sk_frente, nilo_sur, baw])
print('Sudán'); escribir(f'{REPO}/sudan.geojson', [
    (rsf, {'faccion': 'rsf', 'nota': 'Los cinco estados de Darfur, con El Fasher (tomada en octubre de 2025), y casi todo Kordofán Occidental: En Nahud, Babanusa, El Fula y Ghubaish'}),
    (slm, {'faccion': 'slm', 'nota': 'Tawila y el centro y norte de Jebel Marra: zona del SLM/A de Abdel Wahid al-Nur, refugio de los desplazados de El Fasher'}),
    (sdn.difference(disputa), {'faccion': 'saf', 'nota': 'Jartum, el centro, el este y el norte; El Obeid, Bara y Er Rahad en Kordofán Norte; Damazin y Roseires en el Nilo Azul'}),
    (wk_saf, {'faccion': 'saf', 'estado': 'disputada', 'nota': 'Al-Khuwai (tomada por el Ejército en noviembre de 2026) y Abu Zabad: frente del avance hacia En Nahud y Babanusa'}),
    (nk_frente, {'faccion': 'saf', 'estado': 'disputada', 'nota': 'Soudari y Gharb Bara, retomadas por el Ejército en septiembre y octubre de 2026; las RSF siguen en el desierto del oeste'}),
    (sk_frente, {'faccion': 'saf', 'estado': 'disputada', 'nota': 'Kadugli, Dilling, Habila y Al-Quoz: el Ejército rompió el asedio en enero y febrero de 2026, pero las RSF y el SPLM-N siguen atacando'}),
    (nuba, {'faccion': 'splmn', 'nota': 'Montes Nuba: Kauda, Heiban, Um Durein y Al Buram'}),
    (nilo_sur, {'faccion': 'splmn', 'estado': 'disputada', 'nota': 'Sur del Nilo Azul: Kurmuk y Geissan, en manos de las RSF y el SPLM-N; varias localidades sin confirmar'}),
    (baw, {'faccion': 'saf', 'estado': 'disputada', 'nota': 'Baw: las RSF la reclamaron en noviembre de 2026; el Ejército retomó Khor Maganza y Madim a principios de diciembre'}),
], tolerancia=0.006, minimo_km2=5)
