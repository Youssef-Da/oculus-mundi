"""Descarga en z/ las fuentes de las zonas. Lo que ya está descargado no se vuelve a pedir (bórrelo para actualizarlo).

Los barrios y municipios de las zonas de crimen organizado se piden a Nominatim al generar (osm.py), también con caché en z/osm.
"""
import io, json, os, sys, urllib.parse, urllib.request, zipfile

UA = {'User-Agent': 'oculus-mundi'}
os.makedirs('z/gb', exist_ok=True)

def bajar(url, destino, datos=None):
    if os.path.exists(destino):
        return
    print('descargando', destino)
    req = urllib.request.Request(url, data=datos, headers=UA)
    contenido = urllib.request.urlopen(req, timeout=300).read()
    with open(destino, 'wb') as f:
        f.write(contenido)

def overpass(consulta, destino):
    bajar('https://overpass-api.de/api/interpreter', destino, urllib.parse.urlencode({'data': consulta}).encode())

NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
bajar(NE + 'ne_10m_admin_0_countries.geojson', 'z/ne10.geojson')
bajar(NE + 'ne_10m_admin_0_disputed_areas.geojson', 'z/ne_disp.geojson')
bajar(NE + 'ne_10m_admin_0_boundary_lines_land.geojson', 'z/ne_fronteras.geojson')

# Límites administrativos de geoBoundaries (CC BY 4.0), versión simplificada.
for iso, niveles in {'SDN': [1, 2], 'MMR': [1, 2, 3], 'MLI': [1, 2], 'BFA': [1, 2], 'NER': [1, 2], 'COD': [1, 2], 'YEM': [1, 2], 'SYR': [1, 2],
                     'HTI': [1, 2, 3], 'SOM': [1, 2], 'NGA': [1, 2], 'LBN': [1, 2], 'LBY': [1], 'IRQ': [1, 2], 'UKR': [1], 'PSE': [1, 2]}.items():
    for n in niveles:
        destino = f'z/gb/{iso}-ADM{n}.geojson'
        if os.path.exists(destino):
            continue
        meta = json.load(urllib.request.urlopen(urllib.request.Request(f'https://www.geoboundaries.org/api/current/gbOpen/{iso}/ADM{n}/', headers=UA), timeout=120))
        bajar(meta.get('simplifiedGeometryGeoJSON') or meta['gjDownloadURL'], destino)
if not os.path.exists('z/pse1.geojson'):
    os.link('z/gb/PSE-ADM1.geojson', 'z/pse1.geojson')

# Zonas A, B y C de Oslo (Ministerio de Planificación palestino, en HDX de OCHA).
if not os.path.exists('z/oslo/OsloAgreement.shp'):
    bajar('https://data.humdata.org/dataset/d3a843df-a640-4e9d-b867-8ca974c2aa74/resource/86f2707a-dc64-46af-bd41-b31e95611b45/download/osloagreement.zip', 'z/oslo.zip')
    zipfile.ZipFile('z/oslo.zip').extractall('z/oslo')

# Muro de separación de Cisjordania (OCHA, en HDX).
if not os.path.exists('z/muro/Barrier_Jan2018.shp'):
    bajar('https://data.humdata.org/dataset/e782d4c9-d0ce-412c-ad1e-6771be2969b0/resource/95470fef-0d9d-4967-bbd6-cf247b80d578/download/barrier_jan2018.zip', 'z/muro.zip')
    zipfile.ZipFile('z/muro.zip').extractall('z/muro')

# OpenStreetMap: la Línea Amarilla de Gaza y el muro marroquí.
overpass('[out:json][timeout:120];way(1313327399);out meta geom;', 'z/yl.json')
overpass('[out:json][timeout:180];way["wikidata"="Q510052"];out geom;', 'z/berm.json')

# Frente de Ucrania: último mapa de DeepState.
bajar('https://deepstatemap.live/api/history/last', 'z/ds.json')
print('listo')
