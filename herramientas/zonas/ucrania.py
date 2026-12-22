"""Frente de Ucrania desde el último mapa de DeepState: Crimea, Donbás de 2014, lo ocupado desde 2022, la zona gris
y los cambios de los últimos 30 días (avance ruso y territorio recuperado por Ucrania).

Escribe:
- public/data/zones/ucrania.geojson;
- public/data/detalle/ucrania.json: últimos cambios y lo ocupado en cada óblast (el texto fijo de cada óblast sale de textos/ucrania.json);
- en public/data/conflicts.json, la fecha, la nota y la fuente de las zonas de Ucrania.

Solo necesita fijos/ucrania-base.geojson (de ucrania_base.py) y los mapas de DeepState:
    .venv/bin/python ucrania.py --descargar     # baja el mapa del día y los de hace 7 y 30 días
    .venv/bin/python ucrania.py                 # usa los de z/
La publicación (deploy.yml) lo ejecuta en cada actualización con --descargar.
"""
import html, json, os, re, sys, time, urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
os.chdir(AQUI)
from shapely.geometry import shape
from shapely.ops import unary_union
from zonas_lib import REPO, escribir, km2
from detalle import escribir_detalle

API = 'https://deepstatemap.live/api/history'
UA = {'User-Agent': 'oculus-mundi (https://github.com/Youssef-Da/oculus-mundi)'}
MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
CONFLICTOS = AQUI.parents[1] / 'public' / 'data' / 'conflicts.json'


def bajar(url, destino):
    for intento in range(3):
        try:
            datos = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120).read()
            json.loads(datos)  # que sea JSON entero antes de guardarlo
            open(destino, 'wb').write(datos)
            return
        except Exception as e:
            if intento == 2: raise
            print('  reintento', url, e)
            time.sleep(5 * (intento + 1))


os.makedirs('z', exist_ok=True)
descargar = '--descargar' in sys.argv
if descargar or not os.path.exists('z/ds.json'):
    bajar(f'{API}/last', 'z/ds.json')
if descargar or not os.path.exists('z/ds-historial.json'):
    bajar(f'{API}/public', 'z/ds-historial.json')

ultimo = json.load(open('z/ds.json'))
historial = sorted((h for h in json.load(open('z/ds-historial.json')) if h.get('status')), key=lambda h: h['createdAt'])
# El id de cada mapa de DeepState es su marca de tiempo Unix.
ahora = datetime.fromtimestamp(ultimo['id'], timezone.utc)


def mapa_de_hace(dias):
    """El mapa vigente hace <dias> días: el último publicado antes de esa fecha."""
    limite = (ahora - timedelta(days=dias)).strftime('%Y-%m-%dT%H:%M:%S')
    previos = [h for h in historial if h['createdAt'] <= limite]
    if not previos: return None
    h = previos[-1]
    ruta = f'z/ds-{h["id"]}.json'
    if not os.path.exists(ruta): bajar(f'{API}/{h["id"]}/geojson', ruta)
    return json.load(open(ruta))


base = {f['properties']['id']: f for f in json.load(open('fijos/ucrania-base.geojson'))['features']}
ukr = shape(base.pop('ucrania')['geometry']).buffer(0)


def control(features):
    """Devuelve (crimea, ordlo, ocupado, gris) de un mapa de DeepState."""
    occ, crimea, ordlo, lib, gris = [], [], [], [], []
    for f in features:
        if f['geometry']['type'] not in ('Polygon', 'MultiPolygon'): continue
        n = f['properties'].get('name', '')
        g = shape({'type': f['geometry']['type'], 'coordinates': json.loads(json.dumps(f['geometry']['coordinates']).replace(',0]', ']'))}).buffer(0)
        if 'territories.crimea' in n or 'Tuzla' in n: crimea.append(g)
        elif 'territories.ordlo' in n: ordlo.append(g)
        elif 'status.occupied' in n: occ.append(g)
        elif 'status.dismissed' in n: lib.append(g)
        elif 'status.unkno' in n: gris.append(g)
    liberado = unary_union(lib)
    crimea = unary_union(crimea).intersection(ukr)
    ordlo = unary_union(ordlo).difference(liberado).intersection(ukr).difference(crimea)
    ocupado = unary_union(occ + [crimea, ordlo]).difference(liberado).intersection(ukr)
    gris = unary_union(gris).intersection(ukr).difference(ocupado)
    return crimea, ordlo, ocupado, gris


crimea, ordlo, ocupado, gris = control(ultimo['map']['features'])
desde_2022 = ocupado.difference(crimea).difference(ordlo)


def cambios_desde(dias):
    """(avance ruso, recuperado por Ucrania) frente al mapa de hace <dias> días."""
    viejo = mapa_de_hace(dias)
    if viejo is None: return None, None
    _, _, ocupado_antes, _ = control(viejo['features'])
    # Solo lo que cambia de verdad: se descartan astillas de menos de 0,05 km² por redibujar el trazo.
    limpio = lambda g: unary_union([p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and km2(p) >= 0.05])
    return limpio(ocupado.difference(ocupado_antes)), limpio(ocupado_antes.difference(ocupado).difference(gris))


avance30, recuperado30 = cambios_desde(30)
avance7, recuperado7 = cambios_desde(7)
km = lambda g: 0 if g is None or g.is_empty else km2(g)
entero = lambda x: f'{round(x):,}'.replace(',', '.')
fecha_larga = f'{ahora.day} de {MESES[ahora.month - 1]} de {ahora.year}'
fecha_corta = f'{ahora.day} {MESES[ahora.month - 1][:3]} {ahora.year}'
print('Ucrania', entero(km2(ukr)), 'ocupado', entero(km2(ocupado)), f"{100 * km2(ocupado) / km2(ukr):.1f}%", 'gris', entero(km2(gris)),
      '| 30 días: +', entero(km(avance30)), '-', entero(km(recuperado30)), '| 7 días: +', entero(km(avance7)))

zonas = [
    (crimea, {'faccion': 'crimea', 'nota': f'Crimea y Sebastopol, ocupadas desde 2014 (DeepState, {fecha_corta})'}),
    (ordlo, {'faccion': 'donbas', 'nota': f'Partes de Donetsk y Luhansk ocupadas desde 2014 (DeepState, {fecha_corta})'}),
    (desde_2022.difference(avance30) if avance30 else desde_2022, {'faccion': 'rusia', 'nota': f'Ocupado desde la invasión de 2022 (DeepState, {fecha_corta})'}),
    (gris, {'faccion': 'rusia', 'estado': 'disputada', 'nota': 'Zona gris: control sin confirmar'}),
]
if avance30 and not avance30.is_empty:
    zonas.append((avance30, {'faccion': 'avance', 'nota': f'Ocupado por Rusia en los 30 días anteriores al {fecha_larga}: {entero(km(avance30))} km²'}))
if recuperado30 and not recuperado30.is_empty:
    zonas.append((recuperado30, {'faccion': 'recuperado', 'nota': f'Recuperado por Ucrania en los 30 días anteriores al {fecha_larga}: {entero(km(recuperado30))} km²'}))
escribir(REPO + '/ucrania.geojson', zonas, tolerancia=0.0015, minimo_km2=0.05)


# --- Últimos cambios, traducidos de los partes en inglés de DeepState ---
FRASES = [
    # Sujetos
    (r'The (?:Ukrainian )?(?:Armed|Defen[cs]e) Forces(?: of Ukraine)?', 'Ucrania'), (r'The enemy', 'Rusia'),
    # Verbos (de lo más largo a lo más corto)
    (r'(?:have |has )?regained control of the area near', 'recuperó el control de la zona de'),
    (r'(?:have |has )?regained control (?:of|near)', 'recuperó el control cerca de'),
    (r'(?:have |has )?cleared (?:an|the) area near', 'despejó una zona cerca de'),
    (r'(?:have |has )?(?:pushed back the enemy|pushed the enemy back|drove the enemy back|drove back the enemy)', 'hizo retroceder a Rusia'),
    (r'(?:have |has )?liberated', 'liberó'), (r'(?:have |has )?cleared', 'despejó'),
    (r'(?:has )?also advanced', 'también avanzó'), (r'(?:has )?occupied', 'ocupó'), (r'(?:has )?advanced into', 'avanzó hasta'), (r'(?:has )?advanced', 'avanzó'),
    (r'The (?:area|situation|frontline|front line) (near|in) (.+?) has been clarified', r'Se precisó el frente \1 \2'),
    (r',? as well as sus alrededores', ', con sus alrededores'),
    (r'\bnear\b', 'cerca de'), (r'\binto\b', 'hasta'), (r'\bin\b', 'en'), (r',? and\b', ' y'),
]
INGLES = re.compile(r'\b(the|has|have|been|enemy|forces|area|situation|of|was|were|also|towards?|direction|near|advanced)\b', re.I)


def traducir(texto):
    """Traduce las fórmulas habituales; devuelve None si queda algo sin traducir."""
    lugares = []
    def guardar(m):
        lugares.append(html.unescape(m.group(1)).strip())
        return f'§{len(lugares) - 1}§'
    # Va antes que los enlaces: a veces DeepState mete dentro de uno «the surrounding» y deja fuera «areas».
    t = re.sub(r'\b(?:the )?surrounding((?:<[^>]+>)*) areas?\b', r'sus alrededores\1', texto)
    t = re.sub(r'<a [^>]*>(.*?)</a>', guardar, t)
    t = html.unescape(re.sub(r'<[^>]+>', '', t)).strip()
    for patron, sust in FRASES:
        t = re.sub(patron, sust, t)
    t = re.sub(r'en (§\d+§)', r'en \1', t).replace('cerca de en', 'en')
    t = re.sub(r'§(\d+)§', lambda m: lugares[int(m.group(1))], t)
    # Se mira la frase entera, enlaces incluidos: un parte sin traducir se omite, no tumba la actualización.
    return None if INGLES.search(t) else t


def punto(texto):
    m = re.search(r'#[\d.]+/(-?[\d.]+)/(-?[\d.]+)', texto)
    return (float(m.group(2)), float(m.group(1))) if m else None


cambios = []
hace30 = (ahora - timedelta(days=30)).strftime('%Y-%m-%dT%H:%M:%S')
for h in reversed(historial):
    if h['createdAt'] < hace30 or len(cambios) >= 15: break
    en = h.get('descriptionEn') or ''
    es = traducir(en)
    p = punto(en)
    if not es: continue
    fecha = datetime.fromisoformat(h['createdAt'].replace('Z', '+00:00'))
    cambio = {'fecha': fecha.strftime('%Y-%m-%d'), 'texto': es, 'url': re.search(r'href="([^"]+)"', en).group(1) if 'href=' in en else 'https://deepstatemap.live/'}
    if p:  # algunos enlaces llevan coordenadas; otros, solo el id de la localidad en DeepState
        lon, lat = p
        cambio['encuadre'] = [round(lon - 0.12, 3), round(lat - 0.08, 3), round(lon + 0.12, 3), round(lat + 0.08, 3)]
    cambios.append(cambio)

# --- Zona por zona ---
filas = []
if avance30 is not None:
    por_oblast = sorted(((km2(shape(f['geometry']).buffer(0).intersection(avance30)), f['properties']['nombre']) for f in base.values()), reverse=True)
    donde = [f'{n.replace("Óblast de ", "")} ({entero(a)} km²)' for a, n in por_oblast if a >= 1][:3]
    texto = (f'Según DeepState, Rusia ha ocupado unos {entero(km(avance30))} km² en los últimos 30 días ({entero(km(avance7))} km² en los últimos 7) '
             f'y Ucrania ha recuperado unos {entero(km(recuperado30))} km².')
    if donde: texto += f' El avance ruso se concentra en {", ".join(donde[:-1]) + " y " + donde[-1] if len(donde) > 1 else donde[0]}.'
    texto += ' En el mapa, en rojo vivo lo ocupado y en azul lo recuperado en esos 30 días. Pulse un cambio para ir al lugar.'
    cambiado = unary_union([g for g in (avance30, recuperado30) if g is not None and not g.is_empty]) or desde_2022
    filas.append({'id': 'ultimos-30-dias', 'nombre': 'Últimos 30 días', 'cifra': f'+{entero(km(avance30))} km²', 'orden': -1e9, 'geom': cambiado,
                  'texto': texto, 'fuentes': [{'titulo': f'DeepState, {fecha_corta}', 'url': 'https://deepstatemap.live/'}], 'cambios': cambios})

textos = {t['id']: t for t in json.load(open('textos/ucrania.json'))}
for f in base.values():
    id_, es = f['properties']['id'], f['properties']['nombre']
    g = shape(f['geometry']).buffer(0)
    o, z = km2(g.intersection(ocupado)), km2(g.intersection(gris))
    if o < 5 and z < 5: continue
    pct = min(100 * o / km2(g), 100)
    cifra = f'{pct:.0f} % ocupado' if pct >= 1 else ('menos del 1 % ocupado' if o >= 5 else 'zona gris')
    if id_ == 'crimea': cifra = 'ocupada desde 2014'
    fila = {'id': id_, 'nombre': es, 'cifra': cifra, 'orden': -pct, 'geom': g}
    a = km2(g.intersection(avance30)) if avance30 else 0
    r = km2(g.intersection(recuperado30)) if recuperado30 else 0
    if id_ != 'crimea' and (a >= 1 or r >= 1):
        unos = lambda x: f'{"unos " if x >= 2 else ""}{entero(x)} km²'
        partes = ([f'Rusia ocupó {unos(a)}'] if a >= 1 else []) + ([f'Ucrania recuperó {unos(r)}'] if r >= 1 else [])
        t = textos.get(id_, {})
        fila.update({'texto': f'Últimos 30 días: {" y ".join(partes)}. {t.get("texto", "")}'.strip(), 'fuentes': t.get('fuentes', [])})
    filas.append(fila)
escribir_detalle('ucrania', filas)

# --- Fecha, nota y fuente de las zonas en conflicts.json ---
conflictos = json.load(open(CONFLICTOS))
c = next(x for x in conflictos if x['id'] == 'ucrania')
c['zonas_actualizadas'] = ahora.strftime('%Y-%m-%d')
c['fuentes_zonas'] = [x for x in c['fuentes_zonas'] if 'deepstatemap' not in x['url']] + [{'titulo': f'DeepState, {fecha_corta}', 'url': 'https://deepstatemap.live/'}]
nota = (f'El resto del país está bajo control ucraniano. Territorio ocupado y zona gris según el mapa de DeepState del {fecha_larga}: '
        f'unos {entero(round(km2(ocupado) + km2(gris), -3))} km², el {100 * (km2(ocupado) + km2(gris)) / km2(ukr):.0f} % del país.')
if avance30 is not None:
    nota += f' En los últimos 30 días Rusia ocupó unos {entero(km(avance30))} km² y Ucrania recuperó unos {entero(km(recuperado30))} km².'
c['nota_zonas'] = nota
with open(CONFLICTOS, 'w') as fh:
    json.dump(conflictos, fh, ensure_ascii=False, indent=2)
    fh.write('\n')
print(' ', nota)
