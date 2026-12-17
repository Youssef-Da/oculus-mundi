"""Prueba búsquedas de Nominatim (OpenStreetMap) para las zonas de crimen.

    .venv/bin/python probar_osm.py "Quartier Air-Bel, Marseille" "Rinkeby, Stockholm"

Por cada búsqueda dice si da polígono, su nombre completo y su superficie. Respeta el límite de
Nominatim (una petición por segundo) aunque se ejecute en paralelo: usa un cerrojo común y caché en z/osm.
"""
import fcntl, json, os, sys, time, urllib.parse, urllib.request
os.chdir(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, '.')
from shapely.geometry import shape
from zonas_lib import km2

os.makedirs('z/osm', exist_ok=True)


def buscar(q):
    f = f"z/osm/{urllib.parse.quote(q, safe='')}.json"
    if not os.path.exists(f):
        with open('z/osm/.cerrojo', 'w') as cerrojo:
            fcntl.flock(cerrojo, fcntl.LOCK_EX)
            if not os.path.exists(f):
                url = 'https://nominatim.openstreetmap.org/search?' + urllib.parse.urlencode({'q': q, 'format': 'jsonv2', 'polygon_geojson': 1, 'limit': 5})
                datos = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'oculus-mundi'}), timeout=60).read()
                open(f, 'wb').write(datos)
                time.sleep(1.2)
    return json.load(open(f))


for q in sys.argv[1:]:
    res = buscar(q)
    pol = [r for r in res if r['geojson']['type'] in ('Polygon', 'MultiPolygon')]
    if pol:
        r = pol[0]
        print(f'OK  {q!r} -> {r["display_name"][:90]} | {r.get("type")} | {km2(shape(r["geojson"]).buffer(0)):.2f} km²')
    else:
        print(f'NO  {q!r} -> sin polígono; resultados: {[(r["display_name"][:60], r["geojson"]["type"], r.get("lat"), r.get("lon")) for r in res]}')
