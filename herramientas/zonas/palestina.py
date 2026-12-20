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
cisjordania = unary_union(list(oslo.values())).buffer(0)

# El muro de separación (OCHA, trazado de enero de 2018, en UTM 36N). Todo el trazado, también el proyectado, parte
# Cisjordania; lo que queda al oeste del muro y es zona C es la «zona de costura», aislada del resto de Cisjordania.
# Los enclaves palestinos rodeados por el muro (Qalqilya, Bir Nabala…) son zona A o B y no cuentan como costura.
from pyproj import Transformer
from shapely import transform as transformar
_utm = Transformer.from_crs(32636, 4326, always_xy=True)
_muro = shapefile.Reader('z/muro/Barrier_Jan2018.shp')
def _a_grados(g):
    return transformar(g, lambda xy: __import__('numpy').column_stack(_utm.transform(xy[:, 0], xy[:, 1])))
tramos = [(sr.record['Status'], _a_grados(shape(sr.shape.__geo_interface__))) for sr in _muro.shapeRecords()]
muro_todo = unary_union([g for _, g in tramos])
muro_hecho = unary_union([g for s, g in tramos if s in ('Constructed', 'Under Construction')])
piezas = sorted(cisjordania.difference(muro_todo.buffer(0.0008)).geoms, key=km2, reverse=True)
palestina_ab = unary_union([zona_a, oslo['B']])
costura = unary_union([p for p in piezas[1:] if p.intersection(palestina_ab).area < 0.5 * p.area]).intersection(ocupacion_cis)
muro = muro_hecho.buffer(0.0005).intersection(cisjordania.buffer(0.002))
print('costura', round(km2(costura)), 'km²', f"{100 * km2(costura) / km2(cisjordania):.1f} % de Cisjordania")

# Campos de refugiados del norte vaciados por la operación «Muro de Hierro» (enero de 2025) y ocupados por el ejército.
from osm import nominatim
campos = unary_union([
    Point(35.2882, 32.4605).buffer(0.0042),  # Yenín: en OpenStreetMap es solo un punto; unos 0,4 km²
    nominatim('Tulkarm Camp')[1],
    nominatim('مخيم نور شمس')[1],
])
# Todo lo dibujado es el Estado de Palestina (fronteras de 1967); cada zona dice quién manda en ella.
escribir(REPO + '/palestina.geojson', [
    (ocupacion_cis.difference(costura).difference(muro), {'faccion': 'ocupacion', 'nota': 'Zona C, Jerusalén Este anexionada, H2 de Al-Jalil (Hebrón), reservas y tierra de nadie: control israelí total, con las colonias'}),
    (costura.difference(muro), {'faccion': 'costura', 'nota': 'Zona de costura: tierra palestina entre el muro y la Línea Verde, con colonias; los palestinos necesitan un permiso israelí para entrar en sus propias tierras'}),
    (muro, {'faccion': 'muro', 'nota': 'Muro de separación, construido o en obras (OCHA): el 85 % de su trazado va por dentro de Cisjordania; la Corte Internacional de Justicia lo declaró ilegal en 2004'}),
    (oslo['B'].difference(muro), {'faccion': 'zona-b', 'nota': 'Zona B: administración civil palestina, seguridad israelí'}),
    (zona_a.difference(campos).difference(muro), {'faccion': 'zona-a', 'nota': 'Zona A y H1 de Al-Jalil (Hebrón): control civil y de seguridad palestino; el ejército israelí entra igualmente'}),
    (campos, {'faccion': 'campos', 'nota': 'Campos de refugiados de Yenín, Tulkarem y Nur Shams: vaciados desde enero de 2025 (más de 33.000 desplazados) y ocupados por el ejército israelí, que impide el regreso'}),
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
ocupacion_total = unary_union([ocupacion_cis, gaza_ocupada, campos])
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
