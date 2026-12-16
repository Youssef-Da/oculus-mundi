import json, sys
sys.path.insert(0, '.')
import shapefile
from shapely.geometry import shape, Polygon, Point
from shapely.ops import unary_union
from zonas_lib import REPO, escribir, km2

r = shapefile.Reader('z/oslo/OsloAgreement.shp')
oslo = {}
for sr in r.shapeRecords():
    # En el fichero del Ministerio de Planificación el OBJECTID 2 está etiquetado "A" pero es la zona B
    # (contiene Turmus Ayya y Beita; el 31 contiene los centros de Ramala, Nablus y Yenín).
    clase = {2: 'B', 31: 'A'}.get(sr.record['OBJECTID'], sr.record['CLASS'])
    oslo[clase] = shape(sr.shape.__geo_interface__).buffer(0)
print({k: round(km2(v)) for k, v in oslo.items()})

pse = {f['properties']['shapeName']: shape(f['geometry']).buffer(0) for f in json.load(open('z/pse1.geojson'))['features']}
gaza = pse['Gaza']
yl = json.load(open('z/yl.json'))['elements'][0]['geometry']
linea = Polygon([(p['lon'], p['lat']) for p in yl]).buffer(0)
gaza_ocupada = gaza.intersection(linea)
gaza_resto = gaza.difference(linea)
print('Gaza', round(km2(gaza)), 'ocupada', round(km2(gaza_ocupada)), f"{100*km2(gaza_ocupada)/km2(gaza):.0f}%")

ocupacion_cis = unary_union([oslo['C'], oslo['H2'], oslo['Israeli Declared East Jerusalem'], oslo['Nature Reserve'], oslo["No Man's Land"]])
zona_a = unary_union([oslo['A'], oslo['H1']])
# Todo lo dibujado es el Estado de Palestina (fronteras de 1967); cada zona dice quién manda en ella.
escribir(REPO + '/palestina.geojson', [
    (ocupacion_cis, {'faccion': 'ocupacion', 'nota': 'Zona C, Jerusalén Este anexionada, H2 de Al-Jalil (Hebrón), reservas y tierra de nadie: control israelí total, con las colonias'}),
    (oslo['B'], {'faccion': 'zona-b', 'nota': 'Zona B: administración civil palestina, seguridad israelí'}),
    (zona_a, {'faccion': 'zona-a', 'nota': 'Zona A y H1 de Al-Jalil (Hebrón): control civil y de seguridad palestino; el ejército israelí entra igualmente'}),
    (gaza_ocupada, {'faccion': 'ocupacion', 'nota': 'Gaza al este de la Línea Amarilla: ocupación militar israelí'}),
    (gaza_resto, {'faccion': 'gaza', 'nota': 'Gaza al oeste de la Línea Amarilla: población palestina cercada y bajo bombardeos'}),
], tolerancia=0.001, minimo_km2=0.1)

# Zona por zona: qué parte de cada gobernación está bajo ocupación total.
from detalle import escribir_detalle
NOMBRES = {
    'Jenin': ('yenin', 'Yenín'), 'Tubas': ('tubas', 'Tubas'), 'Tulkarm': ('tulkarem', 'Tulkarem'), 'Nablus': ('nablus', 'Nablus'),
    'Qalqiliya': ('qalqilya', 'Qalqilya'), 'Salfit': ('salfit', 'Salfit'), 'Ramallah & Al Bireh': ('ramala', 'Ramala y Al-Bira'),
    'Jericho & Al Aghwar': ('jerico', 'Jericó y el valle del Jordán'), 'Jerusalem': ('al-quds', 'Al-Quds (Jerusalén)'), 'Bethlehem': ('belen', 'Belén'),
    'Hebron': ('al-jalil', 'Al-Jalil (Hebrón)'), 'North Gaza': ('gaza-norte', 'Gaza Norte'), 'Gaza': ('gaza', 'Gaza'),
    'Deir Al Balah': ('deir-al-balah', 'Deir al-Balah'), 'Khan Yunis': ('jan-yunis', 'Jan Yunis'), 'Rafah': ('rafah', 'Rafah'),
}
ORDEN = list(NOMBRES)
ocupacion_total = unary_union([ocupacion_cis, gaza_ocupada])
filas = []
for f in json.load(open('z/gb/PSE-ADM2.geojson'))['features']:
    n = f['properties']['shapeName']
    g = shape(f['geometry']).buffer(0)
    id_, es = NOMBRES[n]
    pct = min(100, 100 * km2(g.intersection(ocupacion_total)) / km2(g))
    en_gaza = g.intersection(gaza).area > g.area / 2
    cifra = f"{pct:.0f} % ocupado (Línea Amarilla)" if en_gaza else f"{pct:.0f} % bajo ocupación total"
    filas.append({'id': id_, 'nombre': es, 'cifra': cifra, 'orden': ORDEN.index(n), 'geom': g})
escribir_detalle('palestina', filas)
