import json, os, time, urllib.parse, urllib.request
from shapely.geometry import shape

def nominatim(q, cache='z/osm'):
    f = f"{cache}/{urllib.parse.quote(q, safe='')}.json"
    if not os.path.exists(f):
        url = 'https://nominatim.openstreetmap.org/search?' + urllib.parse.urlencode({'q': q, 'format': 'jsonv2', 'polygon_geojson': 1, 'limit': 5})
        req = urllib.request.Request(url, headers={'User-Agent': 'oculus-mundi'})
        data = urllib.request.urlopen(req, timeout=60).read()
        open(f, 'wb').write(data)
        time.sleep(1.1)
    res = json.load(open(f))
    pol = [r for r in res if r['geojson']['type'] in ('Polygon', 'MultiPolygon')]
    if not pol: raise SystemExit(f'sin polígono: {q} -> {[(r["display_name"][:60], r["geojson"]["type"]) for r in res]}')
    r = pol[0]
    return r, shape(r['geojson']).buffer(0)
