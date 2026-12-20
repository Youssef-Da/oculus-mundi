"""Zonas de las tensiones de Europa: guerra híbrida rusa, Transnistria, Abjasia y Osetia del Sur, norte de Kosovo.

Las entradas de conflicts.json propuestas están en propuestas/<id>.json.
Los puntos concretos (aeropuertos, bases, lugares de sabotaje) son círculos aproximados alrededor del sitio;
las zonas marítimas son el mar de Natural Earth (caja menos tierra) donde se concentran los incidentes.
"""
import math
from admin import *
from shapely.geometry import box, LineString, Point
from shapely.affinity import scale

tierra = unary_union([ne_pais(a3) for a3 in ('FIN', 'EST', 'RUS', 'SWE', 'LVA', 'LTU', 'POL', 'DEU', 'DNK', 'NOR', 'BGR', 'ROU', 'TUR', 'UKR')]).buffer(0)


def circulo(lat, lon, km):
    """Círculo de radio aproximado en km (corrige la longitud por la latitud)."""
    return scale(Point(lon, lat).buffer(km / 111.0, 48), 1 / math.cos(math.radians(lat)), 1)


def mar(oeste, sur, este, norte):
    return box(oeste, sur, este, norte).difference(tierra)


def franja(pais_g, vecino_g, km):
    """Parte de pais_g a menos de km kilómetros de vecino_g."""
    # Margen en grados medido en latitud (el más estrecho de los dos ejes): al menos km kilómetros en todas direcciones.
    return pais_g.intersection(vecino_g.buffer(km / 111.0)).buffer(0)


# ---------------------------------------------------------------------------------------------
# 1. Guerra híbrida rusa en Europa: solo noticias, sin zonas (los incidentes sueltos no forman un territorio).
# ---------------------------------------------------------------------------------------------
print('Guerra híbrida: sin zonas')
escribir(f'{REPO}/guerra-hibrida.geojson', [])

# ---------------------------------------------------------------------------------------------
# 2. Transnistria
# ---------------------------------------------------------------------------------------------
print('Transnistria')
mda = pais('MDA')
pmr = unidades('MDA', 'ADM1', ['Transnistria', 'Bender'])
seguridad = mda.intersection(pmr.buffer(0.1)).difference(pmr)
rusos = circulo(47.773, 29.215, 5).union(circulo(46.840, 29.630, 4)).union(circulo(46.830, 29.480, 3))
escribir(f'{REPO}/transnistria.geojson', [
    (mda.difference(pmr).difference(seguridad), {'faccion': 'moldavia'}),
    (seguridad, {'faccion': 'moldavia', 'estado': 'disputada', 'nota': 'Zona de seguridad del Dniéster (aproximada): patrullada por la fuerza conjunta de paz ruso-moldavo-transnistria desde 1992'}),
    (pmr.difference(rusos), {'faccion': 'transnistria', 'nota': 'Margen izquierda del Dniéster y Bender: autoridades separatistas de Tiraspol. Algunas aldeas de la margen izquierda (Cocieri, Molovata Nouă, Coșnița) las administra Chisináu, y Tiraspol controla a su vez varias aldeas de la margen derecha junto a Bender (Chițcani, Cremenciug, Gîsca), que el límite administrativo no incluye'}),
    (rusos, {'faccion': 'rusia', 'nota': 'Grupo Operativo de Fuerzas Rusas: depósito de munición de Cobasna (unas 20.000 t heredadas de la URSS) y bases de Tiraspol y Bender'}),
], tolerancia=0.002)

# ---------------------------------------------------------------------------------------------
# 3. Abjasia y Osetia del Sur
# ---------------------------------------------------------------------------------------------
print('Georgia')
abjasia, osetia = ne('Abkhazia', campo='BRK_NAME'), ne('South Ossetia', campo='BRK_NAME')
geo_ = ne_pais('GEO').union(abjasia).union(osetia).buffer(0)
# Franja de 3 km en el lado controlado por Georgia junto a la línea de ocupación de Osetia del Sur
borde = geo_.difference(abjasia).difference(osetia).intersection(osetia.buffer(0.035))
escribir(f'{REPO}/georgia.geojson', [
    (geo_.difference(abjasia).difference(osetia).difference(borde), {'faccion': 'georgia'}),
    (borde, {'faccion': 'georgia', 'estado': 'disputada', 'nota': 'Franja de unos 3 km junto a la línea de ocupación de Osetia del Sur: detenciones de vecinos y «borderización» (vallas y carteles que avanzan sobre tierras georgianas)'}),
    (abjasia, {'faccion': 'rusia', 'nota': 'Abjasia: república separatista reconocida por Rusia desde 2008, con la base militar rusa de Gudauta'}),
    (osetia, {'faccion': 'rusia', 'nota': 'Osetia del Sur (incluido Akhalgori): república separatista reconocida por Rusia desde 2008, con la 4.ª base militar rusa'}),
], tolerancia=0.002)

# ---------------------------------------------------------------------------------------------
# 4. Norte de Kosovo
# ---------------------------------------------------------------------------------------------
print('Norte de Kosovo')
kos = pais('XKX')
norte = unidades('XKX', 'ADM2', ['Municipality of Leposaviq', 'Municipality of Zveçan', 'Municipality of Zubin Potok', 'Municipality of North Mitrovica'])
incidentes = [
    (circulo(42.974, 20.781, 3), 'Monasterio de Banjska: ataque de un comando serbio armado contra la policía de Kosovo, cuatro muertos (24 sep 2023)'),
    (circulo(42.904, 20.733, 3), 'Varage (Zubin Potok): explosión en el canal Ibar-Lepenac, que abastece de agua a buena parte de Kosovo (29 nov 2024)'),
    (circulo(42.909, 20.839, 2.5), 'Zvečan: choques ante el ayuntamiento con decenas de soldados de la KFOR heridos (29 may 2023)'),
    (circulo(42.891, 20.867, 2), 'Puente principal sobre el Ibar en Mitrovica: cerrado al tráfico rodado, divide la parte serbia y la albanesa'),
    (circulo(43.153, 20.832, 3).union(circulo(42.969, 21.017, 3)), 'Pasos fronterizos de Jarinje y Brnjak con Serbia: barricadas en 2011, 2021 y 2022'),
]
puntos = unary_union([g for g, _ in incidentes])
escribir(f'{REPO}/norte-kosovo.geojson', [
    (kos.difference(norte).difference(puntos), {'faccion': 'kosovo'}),
    (norte.difference(puntos), {'faccion': 'norte', 'estado': 'disputada', 'nota': 'Leposavić, Zvečan, Zubin Potok y Mitrovica Norte: municipios de mayoría serbia; alcaldes de la Lista Serbia desde diciembre de 2025'}),
    *[(g, {'faccion': 'incidentes', 'nota': n}) for g, n in incidentes],
], tolerancia=0.001)
