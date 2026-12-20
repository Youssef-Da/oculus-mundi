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
# 1. Guerra híbrida rusa en Europa
# ---------------------------------------------------------------------------------------------
print('Guerra híbrida')
blr = ne_pais('BLR')
frontera_bielorrusa = unary_union([franja(ne_pais(a3), blr, 15) for a3 in ('POL', 'LTU', 'LVA')])
escribir(f'{REPO}/guerra-hibrida.geojson', [
    # Drones, misiles y violaciones del espacio aéreo
    (circulo(55.618, 12.656, 12), {'faccion': 'drones', 'nota': 'Aeropuerto de Copenhague-Kastrup: cerrado unas cuatro horas por drones (22-23 sep 2025)'}),
    (circulo(60.197, 11.100, 12), {'faccion': 'drones', 'nota': 'Aeropuerto de Oslo-Gardermoen: espacio aéreo cerrado por drones (22-23 sep 2025)'}),
    (circulo(57.093, 9.849, 12), {'faccion': 'drones', 'nota': 'Aalborg (aeropuerto y base aérea) y base de Karup: drones sobre instalaciones militares danesas (sep 2025)'}),
    (circulo(48.354, 11.786, 12), {'faccion': 'drones', 'nota': 'Aeropuerto de Múnich: dos cierres por drones en 24 horas (2-3 oct 2025)'}),
    (circulo(50.901, 4.484, 10).union(circulo(50.637, 5.443, 8)).union(circulo(51.168, 5.470, 8)).union(circulo(50.455, 6.211, 8)),
     {'faccion': 'drones', 'nota': 'Bélgica: drones sobre los aeropuertos de Bruselas y Lieja y las bases de Kleine-Brogel y Elsenborn (oct-nov 2025)'}),
    (circulo(51.554, 23.353, 25), {'faccion': 'drones', 'nota': 'Lublin oriental: unos 19 drones rusos en el espacio aéreo polaco, derribos de la OTAN y una casa alcanzada en Wyryki (9-10 sep 2025); misil Kh-101 caído en la región de Lublin (30 jul 2026)'}),
    (circulo(50.438, 22.850, 15), {'faccion': 'drones', 'nota': 'Nowy Lipowiec (Lublin): dos misiles rusos, uno de ellos un Kh-101, y un dron a reacción cayeron en Polonia durante un ataque contra Ucrania (20 nov 2026)'}),
    (circulo(45.180, 28.800, 25), {'faccion': 'drones', 'nota': 'Tulcea, en el delta del Danubio: caen restos de drones rusos desde 2023 por los ataques a los puertos ucranianos del Danubio; en julio de 2026 Rumanía derribó por primera vez un dron ruso sobre su territorio'}),
    # Sabotajes, incendios y complots
    (circulo(51.432, 12.241, 10), {'faccion': 'sabotaje', 'nota': 'Aeropuerto de Leipzig/Halle: complot fallido para hacer estallar aviones de carga con un dron con explosivos (ago 2026); Berlín culpó a Rusia el 1 de septiembre'}),
    (circulo(48.137, 11.575, 8), {'faccion': 'sabotaje', 'nota': 'Múnich: artefactos incendiarios en oficinas de las empresas de defensa Rohde & Schwarz y Helsing (denunciado en octubre de 2026 por el Frankfurter Allgemeine Zeitung)'}),
    (circulo(51.674, 21.752, 8), {'faccion': 'sabotaje', 'nota': 'Mika (Garwolin): explosión en la línea ferroviaria Varsovia-Lublin, usada para la ayuda a Ucrania (nov 2025)'}),
    (circulo(52.305, 20.985, 6), {'faccion': 'sabotaje', 'nota': 'Varsovia: incendio del centro comercial Marywilska 44, atribuido a la inteligencia rusa (may 2024)'}),
    (circulo(44.362, 28.488, 10), {'faccion': 'sabotaje', 'nota': 'Base de la OTAN de Mihail Kogălniceanu (Constanza): Rumanía frustró intentos de sabotaje y reclutamiento para espiarla (nov-dic 2026)'}),
    # Mar: cables submarinos y flota fantasma
    (mar(22.3, 59.15, 28.5, 60.7), {'faccion': 'mar', 'nota': 'Golfo de Finlandia: Balticconnector (oct 2023), Estlink 2 y cables cortados por el petrolero Eagle S de la flota fantasma (dic 2024) y cable Helsinki-Tallin dañado por el Fitburg (31 dic 2025)'}),
    (mar(17.6, 55.6, 21.9, 58.0), {'faccion': 'mar', 'nota': 'Báltico central (Gotland, Letonia, Lituania): cables C-Lion1 y BCS (nov 2024), cable Letonia-Gotland (ene 2025) y cable cerca de Liepāja (ene 2026)'}),
    (mar(9.8, 57.3, 11.6, 58.2), {'faccion': 'mar', 'nota': 'Skagen: paso y fondeadero de los petroleros de la flota fantasma rusa hacia el Báltico'}),
    (circulo(42.600, 28.600, 30).difference(tierra), {'faccion': 'mar', 'nota': 'Mar Negro frente a Bulgaria: cuatro mercantes hundidos por drones aéreos y de superficie fuera de las aguas búlgaras (oct 2026)'}),
    # Presión desde Bielorrusia
    (frontera_bielorrusa, {'faccion': 'frontera', 'nota': 'Franja de 15 km de Polonia, Lituania y Letonia junto a Bielorrusia: migración instrumentalizada, globos de contrabando que cerraron el aeropuerto de Vilna (oct 2025) y daños a la valla letona (2026)'}),
    (circulo(54.637, 25.288, 8), {'faccion': 'frontera', 'nota': 'Aeropuerto de Vilna: cierres repetidos por globos lanzados desde Bielorrusia (oct 2025)'}),
], tolerancia=0.003)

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
