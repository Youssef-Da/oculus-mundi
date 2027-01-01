"""Nomenclátor para ubicar en el mapa las noticias de la prensa (scripts/data/lugares.json).

Con el titular de una noticia se busca el lugar del que habla: una ciudad, una región o, si solo nombra el país,
su capital. Este script prepara la lista de nombres a partir de GeoNames (cities15000, CC BY 4.0):

- Europa, el Mediterráneo y Oriente Medio: ciudades de 15.000 habitantes o más.
- Resto del mundo: ciudades de 150.000 o más, capitales de país y de región.
- Nombres: el oficial, el ASCII y los nombres alternativos en alfabeto latino (Marsella, Marseille, Marseilles...).
  Fuera los que son palabras corrientes en alguno de los diez idiomas que se leen (NOMBRES_COMUNES).
- REGIONES: regiones y territorios que la prensa nombra sin ciudad (Cataluña, Córcega, Cisjordania...).
- capitales: la capital de cada país de herramientas/paises/lista.json, para las noticias que solo nombran el país.

    python3 herramientas/noticias/lugares.py
"""
import csv
import io
import json
import re
import sys
import urllib.request
import zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
CACHE = RAIZ / 'herramientas' / 'zonas' / 'z' / 'geonames'
LISTA = RAIZ / 'herramientas' / 'paises' / 'lista.json'
SALIDA = RAIZ / 'scripts' / 'data' / 'lugares.json'

MEDITERRANEO = {'MA', 'DZ', 'TN', 'LY', 'EG', 'IL', 'PS', 'LB', 'SY', 'JO', 'TR', 'IQ', 'IR', 'CY', 'GE', 'AM', 'AZ', 'SA', 'YE', 'KW', 'AE', 'QA', 'BH', 'OM'}
MIN_CERCA = 15_000
MIN_LEJOS = 150_000

# Nombres de ciudad que también son palabras corrientes (o nombres de pila, países, marcas) en algún idioma: fuera.
NOMBRES_COMUNES = {
    'Mobile', 'Reading', 'Split', 'Bath', 'Hull', 'Orange', 'Sale', 'Bury', 'Wells', 'Normal', 'Independence', 'Hope', 'Union',
    'Marion', 'Concord', 'Lafayette', 'Santa', 'Como', 'Mira', 'Marca', 'Salt', 'Most', 'Weston', 'Grand', 'Central', 'Mission',
    'Pueblo', 'Eagle', 'Temple', 'Gary', 'Kent', 'Lincoln', 'Jackson', 'Mesa', 'Aurora', 'Irving', 'Plano', 'Garland', 'Columbia',
    'Lancaster', 'Lawrence', 'Warren', 'Burlington', 'Clinton', 'Franklin', 'Arlington', 'Jordan', 'Chad', 'Georgia', 'Israel',
    'Liberia', 'Mali', 'Monaco', 'Sens', 'Vence', 'Rang', 'Alba', 'Sora', 'Ponte', 'Montana', 'Grace', 'Carmen', 'Lorena', 'Patos',
    'Marta', 'Cruz', 'Mercedes', 'Dolores', 'Concepción', 'Trinidad', 'Monte', 'Villa', 'Ciudad', 'Puerto', 'Port', 'Nord', 'Sud',
    'West', 'East', 'North', 'South', 'Poste', 'Gaza', 'Kosovo', 'Taiwan', 'Hong Kong', 'Sale', 'Deal', 'March', 'Police', 'Mayo',
    'Lebanon', 'Brazil', 'Cuba', 'Panama', 'Mexico', 'Djibouti', 'Kuwait', 'Singapore', 'Guatemala', 'Luxembourg', 'Andorra',
    'Lake', 'Bay', 'Beach', 'Springs', 'Falls', 'Park', 'City', 'Town', 'Plaza', 'Centro', 'Union City', 'Sport', 'Tours', 'Ede',
}
# Ciudades que deben ganar a homónimos más poblados (la prensa europea habla de estas).
PREFERIDAS = {'Valencia': 'ES', 'Córdoba': 'ES', 'Mérida': 'ES', 'Santiago': 'CL', 'Cartagena': 'ES', 'Guadalajara': 'ES',
              'León': 'ES', 'Leon': 'ES', 'Granada': 'ES', 'Toledo': 'ES', 'Salamanca': 'ES', 'Victoria': 'CA', 'Alexandria': 'EG',
              'Florence': 'IT', 'Paris': 'FR', 'Kingston': 'JM', 'Richmond': 'US', 'Hamilton': 'CA', 'Lima': 'PE', 'Rosario': 'AR',
              'Tripoli': 'LY', 'Rafah': 'PS', 'Trípoli': 'LY', 'Tripolis': 'LY', 'Birmingham': 'GB', 'Cambridge': 'GB', 'Manchester': 'GB'}

# Nombres en español que GeoNames no trae (o trae con otra grafía): nombre → nombre de GeoNames.
EXONIMOS = {
    'Yenín': 'Janīn', 'Jenín': 'Janīn', 'Tulkarem': 'Ţūlkarm', 'Tulkarm': 'Ţūlkarm', 'Jan Yunis': 'Khān Yūnis', 'Khan Younis': 'Khān Yūnis',
    'Khan Yunis': 'Khān Yūnis', 'Ramala': 'Ramallah', 'Belén': 'Bethlehem', 'Hebrón': 'Hebron', 'Al Jalil': 'Hebron', 'Rafah': 'Rafaḩ',
    'Deir al Balah': 'Dayr al Balaḩ', 'Yabalia': 'Jabālyā', 'Jabalia': 'Jabālyā', 'Qalqilia': 'Qalqīlyah', 'Qalqilya': 'Qalqīlyah',
    'Tiro': 'Tyre', 'Sidón': 'Sidon', 'Baalbek': 'Baalbek', 'Alepo': 'Aleppo', 'Homs': 'Homs', 'Hama': 'Ḩamāh', 'Idlib': 'Idlib',
    'Deraa': 'Dar‘ā', 'Daraa': 'Dar‘ā', 'Latakia': 'Latakia', 'Bengasi': 'Benghazi', 'Misrata': 'Misratah', 'Mosul': 'Mosul', 'Basora': 'Basrah',
    'Jartum': 'Khartoum', 'El Fasher': 'El Fasher', 'Mogadiscio': 'Mogadishu', 'Saná': 'Sanaa', 'Adén': 'Aden', 'Hodeida': 'Al Ḩudaydah', 'Hodeidah': 'Al Ḩudaydah',
    'Járkov': 'Kharkiv', 'Jersón': 'Kherson', 'Zaporiyia': 'Zaporizhzhya', 'Odesa': 'Odesa', 'Mikolaiv': 'Mykolayiv', 'Dnipró': 'Dnipro',
    'Pokrovsk': 'Pokrovsk', 'Kramatorsk': 'Kramatorsk', 'Kiev': 'Kyiv', 'Kyiv': 'Kyiv', 'Leópolis': 'Lviv',
}

# Regiones y territorios que la prensa nombra sin ciudad: nombres → (lugar, lat, lon, país).
REGIONES = [
    (['Cataluña', 'Catalunya', 'Catalonia', 'Catalogne', 'Katalonien', 'Catalogna', 'Catalunha', 'Catalonië', 'Puigdemont', 'Junts',
      'Generalitat', 'Parlament', 'Salvador Illa', 'ERC'], 'Cataluña', 41.39, 2.17, 'es'),
    (['País Vasco', 'Euskadi', 'Basque Country', 'Pays basque', 'Baskenland', 'Paesi Baschi', 'Lehendakari', 'Pradales', 'EH Bildu',
      'Bildu'], 'País Vasco', 43.26, -2.93, 'es'),
    (['Galicia', 'Galice', 'Galizien'], 'Galicia', 42.88, -8.54, 'es'),
    (['Andalucía', 'Andalusia', 'Andalousie', 'Andalusien'], 'Andalucía', 37.39, -5.98, 'es'),
    (['Canarias', 'Canary Islands', 'Islas Canarias', 'Îles Canaries', 'Kanaren', 'Canarie'], 'Canarias', 28.12, -15.43, 'es'),
    (['Baleares', 'Balearic Islands', 'Illes Balears', 'Mallorca', 'Majorca'], 'Baleares', 39.57, 2.65, 'es'),
    (['Ceuta'], 'Ceuta', 35.89, -5.32, 'es'),
    (['Melilla'], 'Melilla', 35.29, -2.94, 'es'),
    (['Navarra', 'Navarre'], 'Navarra', 42.82, -1.64, 'es'),
    (['Corse', 'Córcega', 'Corsica', 'Korsika'], 'Córcega', 41.93, 8.74, 'fr'),
    (['Bretagne', 'Bretaña', 'Brittany'], 'Bretaña', 48.11, -1.68, 'fr'),
    (['Nouvelle-Calédonie', 'Nueva Caledonia', 'New Caledonia', 'Kanaky'], 'Nueva Caledonia', -22.27, 166.45, 'fr'),
    (['Mayotte'], 'Mayotte', -12.78, 45.23, 'fr'),
    (['Martinique', 'Martinica'], 'Martinica', 14.61, -61.07, 'fr'),
    (['Guadeloupe', 'Guadalupe'], 'Guadalupe', 16.24, -61.53, 'fr'),
    (['Scotland', 'Escocia', 'Écosse', 'Schottland', 'Scozia'], 'Escocia', 55.95, -3.19, 'gb'),
    (['Wales', 'Gales', 'Pays de Galles'], 'Gales', 51.48, -3.18, 'gb'),
    (['Northern Ireland', 'Irlanda del Norte', 'Irlande du Nord', 'Nordirland'], 'Irlanda del Norte', 54.6, -5.93, 'gb'),
    (['Flandes', 'Flanders', 'Flandre', 'Vlaanderen', 'Flandern'], 'Flandes', 51.05, 3.72, 'be'),
    (['Valonia', 'Wallonia', 'Wallonie', 'Wallonië'], 'Valonia', 50.47, 4.87, 'be'),
    (['Baviera', 'Bavaria', 'Bayern', 'Bavière'], 'Baviera', 48.14, 11.58, 'de'),
    (['Sicilia', 'Sicily', 'Sicile', 'Sizilien'], 'Sicilia', 38.12, 13.36, 'it'),
    (['Cerdeña', 'Sardinia', 'Sardegna', 'Sardaigne'], 'Cerdeña', 39.22, 9.11, 'it'),
    (['Lampedusa'], 'Lampedusa', 35.51, 12.6, 'it'),
    (['Calabria', 'Calabre'], 'Calabria', 38.91, 16.59, 'it'),
    (['Lombardía', 'Lombardy', 'Lombardia', 'Lombardie'], 'Lombardía', 45.46, 9.19, 'it'),
    (['Groenlandia', 'Greenland', 'Groenland', 'Grönland', 'Kalaallit Nunaat'], 'Groenlandia', 64.18, -51.72, 'dk'),
    (['Feroe', 'Faroe Islands', 'Føroyar'], 'Islas Feroe', 62.01, -6.77, 'dk'),
    (['Crimea', 'Crimée', 'Krim'], 'Crimea', 44.95, 34.1, 'ua'),
    (['Donbás', 'Donbas', 'Donbass'], 'Donbás', 48.0, 37.8, 'ua'),
    (['Transnistria', 'Transnistrie', 'Transnistrien', 'Pridnestrovie'], 'Transnistria', 46.84, 29.63, 'md'),
    (['Abjasia', 'Abkhazia', 'Abkhazie', 'Abchasien'], 'Abjasia', 43.0, 41.02, 'ge'),
    (['Osetia del Sur', 'South Ossetia', 'Ossétie du Sud', 'Südossetien'], 'Osetia del Sur', 42.22, 43.97, 'ge'),
    (['Kaliningrado', 'Kaliningrad'], 'Kaliningrado', 54.71, 20.51, 'ru'),
    (['Chechenia', 'Chechnya', 'Tchétchénie', 'Tschetschenien'], 'Chechenia', 43.32, 45.69, 'ru'),
    (['Cisjordania', 'West Bank', 'Cisjordanie', 'Westjordanland', 'Cisgiordania'], 'Cisjordania', 31.9, 35.2, 'ps'),
    (['Franja de Gaza', 'Gaza Strip', 'Bande de Gaza', 'Gazastreifen', 'Striscia di Gaza', 'Gaza'], 'Franja de Gaza', 31.5, 34.45, 'ps'),
    (['Jerusalén Este', 'East Jerusalem', 'Jérusalem-Est', 'Ostjerusalem'], 'Jerusalén Este', 31.78, 35.23, 'ps'),
    (['Altos del Golán', 'Golán', 'Golan Heights', 'Golan'], 'Altos del Golán', 33.0, 35.75, 'sy'),
    (['Kurdistán', 'Kurdistan'], 'Kurdistán iraquí', 36.19, 44.01, 'iq'),
    (['Sáhara Occidental', 'Western Sahara', 'Sahara occidental', 'Westsahara'], 'Sáhara Occidental', 27.15, -13.2, 'eh'),
    (['Kosovo', 'Kosova'], 'Kosovo', 42.66, 21.17, 'xk'),
    (['Darfur', 'Darfour'], 'Darfur', 13.63, 25.35, 'sd'),
    (['Tigray', 'Tigré'], 'Tigray', 13.5, 39.47, 'et'),
    (['Cachemira', 'Kashmir', 'Cachemire', 'Kaschmir'], 'Cachemira', 34.08, 74.8, 'in'),
    (['Taiwán', 'Taiwan', 'Taïwan'], 'Taiwán', 25.03, 121.56, 'tw'),
    (['Hong Kong'], 'Hong Kong', 22.32, 114.17, 'cn'),
    (['Xinjiang'], 'Xinjiang', 43.83, 87.62, 'cn'),
    (['Tíbet', 'Tibet'], 'Tíbet', 29.65, 91.1, 'cn'),
    (['Puerto Rico', 'Porto Rico'], 'Puerto Rico', 18.47, -66.11, 'us'),
]


# Capitales que no salen como tales en GeoNames, en la línea del proyecto: Jerusalén Este para Palestina; para Israel,
# Tel Aviv, donde están casi todas las embajadas.
CAPITALES = {'ps': ('Jerusalén Este', 31.78, 35.23), 'il': ('Tel Aviv', 32.08, 34.78)}


# Diccionarios ortográficos de LibreOffice (MPL/LGPL/GPL según idioma) de los diez idiomas que se leen. En ellos las palabras
# corrientes van en minúscula y los nombres propios con mayúscula: un nombre de una palabra que esté en minúscula en alguno
# («from», «media», «para», «auch», «este») es una palabra corriente y se descarta, salvo las ciudades de
# CIUDADES_PALABRA, que la prensa nombra a menudo.
DICCIONARIOS = ['en/en_US', 'en/en_GB', 'es/es_ES', 'fr_FR/dictionaries/fr', 'it_IT/it_IT', 'de/de_DE_frami', 'pt_PT/pt_PT',
                'pt_BR/pt_BR', 'nl_NL/nl_NL', 'sv_SE/dictionaries/sv_SE', 'da_DK/da_DK', 'no/nb_NO']
CIUDADES_PALABRA = {
    'Paris', 'París', 'Lyon', 'Bordeaux', 'Burdeos', 'Nantes', 'Rennes', 'Toulouse', 'Lille', 'Marseille', 'Marsella', 'Strasbourg',
    'Estrasburgo', 'Montpellier', 'Grenoble', 'Rouen', 'Toulon', 'Dijon', 'Calais', 'Bayonne', 'Valence', 'Ajaccio', 'Bastia', 'Brest',
    'Madrid', 'Barcelona', 'Valencia', 'Sevilla', 'Granada', 'Córdoba', 'Málaga', 'Palma', 'Cuenca', 'Girona', 'Murcia', 'Cádiz',
    'Bilbao', 'Toledo', 'Burgos', 'León', 'Vigo', 'Santander', 'Alicante', 'Zaragoza', 'Pamplona', 'Lleida', 'Tarragona',
    'Roma', 'Rome', 'Milano', 'Milan', 'Milán', 'Napoli', 'Naples', 'Nápoles', 'Torino', 'Turin', 'Turín', 'Genova', 'Génova',
    'Venezia', 'Venecia', 'Venice', 'Firenze', 'Florencia', 'Bologna', 'Bolonia', 'Palermo', 'Catania', 'Bari', 'Mosca', 'Latina',
    'Berlin', 'Berlín', 'Hamburg', 'Hamburgo', 'München', 'Munich', 'Múnich', 'Köln', 'Colonia', 'Frankfurt', 'Fráncfort', 'Dresden',
    'Leipzig', 'Bremen', 'Hannover', 'Essen', 'Bonn', 'Wien', 'Viena', 'Vienna', 'Bern', 'Berna', 'Genève', 'Ginebra', 'Geneva',
    'Bruxelles', 'Brussels', 'Bruselas', 'Brussel', 'Antwerpen', 'Amberes', 'Gent', 'Liège', 'Amsterdam', 'Rotterdam', 'Utrecht',
    'London', 'Londres', 'Manchester', 'Birmingham', 'Liverpool', 'Glasgow', 'Edinburgh', 'Belfast', 'Dublin', 'Dublín', 'Cardiff',
    'Lisboa', 'Lisbon', 'Porto', 'Oporto', 'Atenas', 'Athens', 'Stockholm', 'Estocolmo', 'Oslo', 'København', 'Copenhague', 'Malmö',
    'Warszawa', 'Varsovia', 'Warsaw', 'Praha', 'Praga', 'Prague', 'Budapest', 'Bucarest', 'Sofia', 'Sofía', 'Beograd', 'Belgrado',
    'Zagreb', 'Sarajevo', 'Tirana', 'Skopje', 'Kyiv', 'Kiev', 'Odesa', 'Moscow', 'Moscú', 'Minsk', 'Riga', 'Vilnius', 'Tallinn',
    'Istanbul', 'Estambul', 'Ankara', 'Beirut', 'Damasco', 'Damascus', 'Bagdad', 'Baghdad', 'Tripoli', 'Trípoli', 'Túnez', 'Tunis',
    'Argel', 'Alger', 'Rabat', 'Casablanca', 'Tánger', 'Tanger', 'Cairo', 'El Cairo', 'Amman', 'Ammán', 'Ramallah', 'Ramala', 'Nablus',
    'Hebron', 'Hebrón', 'Rafah', 'Tel Aviv', 'Haifa', 'Teherán', 'Tehran', 'Lima', 'Santiago', 'Caracas', 'Bogotá', 'Quito',
    'Sirte', 'Chihuahua', 'Sucre', 'Limerick', 'Trier', 'Mestre', 'Perm', 'Ganja', 'Tarsus', 'Pecs', 'Ruse', 'Malaga', 'Liege',
    'Washington', 'Chicago', 'Boston', 'Detroit', 'Miami', 'Houston', 'Dallas', 'Phoenix', 'Denver', 'Seattle', 'Atlanta',
}
# Palabras corrientes de un solo idioma (o dos) que han salido en titulares como falsos lugares.
NOMBRES_COMUNES |= {
    'Auch', 'Este', 'Gran', 'Justicia', 'Universidad', 'Tarde', 'Baja', 'Alta', 'Media', 'Cine', 'Crema', 'Metro', 'Banda', 'Borsa',
    'Volo', 'Praia', 'Tarifa', 'Guarda', 'Minas', 'Klar', 'Ihren', 'Barn', 'Greve', 'From', 'Para', 'Time', 'Human', 'International',
    'Same', 'Best', 'Rich', 'Boom', 'Fleet', 'Busk', 'Shot', 'Marks', 'Tale', 'Center', 'Care', 'Tell', 'Tour', 'Wave', 'Cars',
    'Come', 'Petit', 'Rugby', 'Mosca', 'Nico', 'Luce', 'Bimbo', 'Mira', 'Serra', 'Samba', 'Franca', 'Soledad', 'Oral', 'Golfe',
}
# Apellidos, nombres de pila y palabras que son el nombre alternativo de alguna ciudad («Ataque» es Ataq, en Yemen;
# «Africa», Mahdia, en Túnez). También mandan sobre CIUDADES_PALABRA.
FALSOS_LUGARES = {
    'Hamas', 'Ariana', 'Galata',
    'Ataque', 'Ataki', 'Attak', 'Atak', 'Africa', 'Castro', 'Latina', 'Nada', 'Luis',
    'Juan', 'Pascal', 'Manos', 'George', 'Ivanov', 'Hassan', 'Iglesias', 'Karina', 'Suman',
    'Llorca', 'Flores', 'Colón', 'Altstadt', 'Old City', 'Città Vecchia', 'Citta Vecchia', 'Vieille Ville', 'Rocha',
    'Carrefour', 'Antioquia',
}
NOMBRES_PILA = {'David', 'Natal', 'Papa', 'Sousa', 'Morena', 'Costa', 'Salvador', 'Victoria', 'Santos', 'Nico', 'Luce', 'Bimbo'}


def palabras_corrientes() -> set[str]:
    """Palabras corrientes: en minúscula en los diccionarios de inglés (los titulares ingleses van con mayúsculas) o en los
    de al menos tres de los otros idiomas (cada diccionario trae algún nombre propio en minúscula; tres a la vez, no)."""
    carpeta = RAIZ / 'herramientas' / 'zonas' / 'z' / 'diccionarios'
    carpeta.mkdir(parents=True, exist_ok=True)
    por_idioma: dict[str, set[str]] = {}
    for ruta in DICCIONARIOS:
        f = carpeta / (ruta.rsplit('/', 1)[1] + '.dic')
        if not f.exists():
            print(f'descargando {f.name}', file=sys.stderr)
            urllib.request.urlretrieve(f'https://raw.githubusercontent.com/LibreOffice/dictionaries/master/{ruta}.dic', f)
        datos = f.read_bytes()
        try:
            texto = datos.decode('utf-8-sig')
        except UnicodeDecodeError:
            texto = datos.decode('latin-1')
        # En minúscula y sin la misma palabra con mayúscula en el diccionario (el inglés trae «shanghai» el verbo junto a
        # «Shanghai» la ciudad).
        entradas = {linea.split('/', 1)[0].strip() for linea in texto.splitlines()[1:]}
        idioma = ruta.split('/')[0][:2]
        por_idioma.setdefault(idioma, set()).update(w for w in entradas if w and w[0].islower() and w[0].upper() + w[1:] not in entradas)
    otros: dict[str, int] = {}
    for idioma, ws in por_idioma.items():
        if idioma != 'en':
            for w in ws:
                otros[w] = otros.get(w, 0) + 1
    return por_idioma['en'] | {w for w, n in otros.items() if n >= 3}


def descargar(nombre: str) -> Path:
    destino = CACHE / nombre
    if not destino.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        print(f'descargando {nombre}', file=sys.stderr)
        urllib.request.urlretrieve(f'https://download.geonames.org/export/dump/{nombre}', destino)
    return destino


LATINO = re.compile(r"^[A-ZÀ-ÖØ-ÞĀ-Ž][A-Za-zÀ-ÖØ-öø-ÿĀ-ž'’ .-]*[a-zà-öø-ÿā-ž]$")


def nombres_de(fila: list[str]) -> set[str]:
    todos = {fila[1], fila[2], *fila[3].split(',')}
    return {n.strip() for n in todos if len(n.strip()) >= 4 and LATINO.match(n.strip()) and not re.search(r'\d', n)}


def main() -> None:
    continente = {}
    capital_de = {}
    for linea in descargar('countryInfo.txt').read_text(encoding='utf8').splitlines():
        if linea.startswith('#') or not linea.strip():
            continue
        c = linea.split('\t')
        continente[c[0]] = c[8]
        capital_de[c[0]] = c[5]
    cerca = {cc for cc, ct in continente.items() if ct == 'EU'} | MEDITERRANEO

    with zipfile.ZipFile(descargar('cities15000.zip')) as z:
        texto = z.read('cities15000.txt').decode('utf8')
    filas = list(csv.reader(io.StringIO(texto), delimiter='\t', quoting=csv.QUOTE_NONE))

    lugares = []  # [nombre para mostrar, lat, lon, iso2, población, [nombres]]
    capitales = {}
    for f in filas:
        cc, pob, clase = f[8], int(f[14] or 0), f[7]
        if clase == 'PPLC':
            capitales.setdefault(cc.lower(), (f[1], float(f[4]), float(f[5])))
        if not (pob >= MIN_CERCA and cc in cerca or pob >= MIN_LEJOS or clase in ('PPLC', 'PPLA')):
            continue
        # Fuera de Europa y el Mediterráneo, los nombres alternativos solo para las ciudades grandes (los demás son ruido).
        nombres = nombres_de(f) if cc in cerca or pob >= 1_000_000 else {n for n in (f[1], f[2]) if len(n) >= 4 and LATINO.match(n)}
        lugares.append([f[1], round(float(f[4]), 3), round(float(f[5]), 3), cc.lower(), pob, sorted(nombres), {f[1], f[2]}])

    # Cada nombre, a un solo lugar. Primero cuentan los nombres oficiales (Waterloo es la de Bélgica, no un antiguo nombre
    # de Austin) y después los alternativos; a igualdad, el preferido o el más poblado. Los nombres corrientes, fuera.
    comunes = palabras_corrientes()
    descartados: set[str] = set()

    def corriente(n: str) -> bool:
        if n in FALSOS_LUGARES:
            descartados.add(n)
            return True
        if n in CIUDADES_PALABRA:
            return False
        if n in NOMBRES_COMUNES or n in NOMBRES_PILA or (' ' not in n and n.lower() in comunes):
            descartados.add(n)
            return True
        return False

    # Los nombres de país no son ciudades («Bangladesh» es también una aldea de Armenia): el país se busca aparte.
    terminos_pais = json.loads((RAIZ / 'public' / 'data' / 'paises-terminos.json').read_text(encoding='utf8'))
    for t in terminos_pais.values():
        for m in re.finditer(r'"([^"]+)"|([^\s()"]+)', t):
            w = m.group(1) or m.group(2)
            if w != 'OR' and w not in CIUDADES_PALABRA:
                NOMBRES_COMUNES.add(w)

    dueño: dict[str, int] = {}
    oficial: set[str] = set()
    for i, l in enumerate(lugares):
        for n in l[5]:
            if corriente(n):
                continue
            es_oficial = n in l[6]
            j = dueño.get(n)
            pref = PREFERIDAS.get(n)
            if j is None:
                gana = True
            elif n in oficial and not es_oficial:
                gana = False
            elif es_oficial and n not in oficial:
                gana = True
            elif pref:
                gana = l[3] == pref.lower() and (lugares[j][3] != pref.lower() or l[4] > lugares[j][4])
            else:
                gana = l[4] > lugares[j][4]
            if gana:
                dueño[n] = i
                if es_oficial:
                    oficial.add(n)
    por_lugar: dict[int, list[str]] = {}
    for n, i in dueño.items():
        por_lugar.setdefault(i, []).append(n)

    salida_lugares = []
    for i, ns in sorted(por_lugar.items(), key=lambda x: -lugares[x[0]][4]):
        nombre, lat, lon, cc, pob, _, _ = lugares[i]
        salida_lugares.append({'nombre': nombre, 'lat': lat, 'lon': lon, 'pais': cc, 'n': sorted(ns)})
    por_nombre = {l['nombre']: l for l in salida_lugares}
    for alias, nombre in EXONIMOS.items():
        l = por_nombre.get(nombre)
        if l is None:
            print(f'exónimo sin lugar: {alias} → {nombre}', file=sys.stderr)
        elif alias not in l['n']:
            l['n'].append(alias)
    regiones = [{'nombre': lugar, 'lat': lat, 'lon': lon, 'pais': cc, 'n': ns} for ns, lugar, lat, lon, cc in REGIONES]

    lista = json.loads(LISTA.read_text(encoding='utf8'))
    salida_capitales = {}
    for p in lista:
        iso = p['iso']
        cap = CAPITALES.get(iso) or capitales.get(iso)
        if cap:
            salida_capitales[iso] = {'nombre': p['nombre'], 'lat': round(cap[1], 3), 'lon': round(cap[2], 3)}
        else:
            print(f'sin capital en GeoNames: {iso} {p["nombre"]}', file=sys.stderr)

    if '--descartes' in sys.argv:
        grandes = sorted({(l[4], n) for l in lugares for n in l[5] if n in l[6] and l[4] >= 100_000 and n in descartados}, reverse=True)
        for pob, n in grandes:
            print(f'descartado {n} ({pob})', file=sys.stderr)
    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    SALIDA.write_text(
        json.dumps({'fuente': 'GeoNames (CC BY 4.0)', 'lugares': salida_lugares, 'regiones': regiones, 'capitales': salida_capitales},
                   ensure_ascii=False, separators=(',', ':')) + '\n',
        encoding='utf8',
    )
    print(f'{len(salida_lugares)} lugares, {len(regiones)} regiones, {len(salida_capitales)} capitales → {SALIDA.relative_to(RAIZ)} '
          f'({SALIDA.stat().st_size // 1024} KB)', file=sys.stderr)


if __name__ == '__main__':
    main()
