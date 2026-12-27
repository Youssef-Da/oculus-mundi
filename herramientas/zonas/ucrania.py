"""Frente de Ucrania desde el último mapa de DeepState: Crimea, Donbás de 2014, lo ocupado desde 2022, la zona gris
y los cambios de los últimos 30 días (avance ruso y territorio recuperado por Ucrania).

Escribe:
- public/data/zones/ucrania.geojson;
- public/data/detalle/ucrania.json: últimos cambios y lo ocupado en cada óblast (el texto fijo de cada óblast sale de textos/ucrania.json);
- public/data/frente/ucrania.json: distancia de cada ciudad al frente, direcciones de ataque y ritmo de los cambios;
- public/data/frente/ucrania-historia.json: el frente mes a mes (ver ucrania_historia.py);
- en public/data/conflicts.json, la fecha, la nota y la fuente de las zonas de Ucrania.

Solo necesita fijos/ucrania-base.geojson (de ucrania_base.py), fijos/ucrania-ciudades.json (GeoNames) y los mapas de DeepState:
    .venv/bin/python ucrania.py --descargar     # baja el mapa del día y los de fechas anteriores
    .venv/bin/python ucrania.py                 # usa los de z/
La publicación (deploy.yml) lo ejecuta en cada actualización con --descargar.
"""
import html, json, math, os, re, sys
from datetime import datetime
from pathlib import Path
AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
os.chdir(AQUI)
from shapely import transform
from shapely.geometry import Point, shape
from shapely.ops import unary_union
from zonas_lib import REPO, escribir, km2
from deepstate import SUPERFICIE_UCRANIA, base as leer_base, cargar, control, hace, mapa_en
from detalle import escribir_detalle
import ucrania_historia

MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
CONFLICTOS = AQUI.parents[1] / 'public' / 'data' / 'conflicts.json'

ultimo, ahora, historial = cargar('--descargar' in sys.argv)
ukr, base = leer_base()
crimea, ordlo, ocupado, gris = control(ultimo['map']['features'], ukr)
desde_2022 = ocupado.difference(crimea).difference(ordlo)
_antes = {0: (ocupado, gris)}


def hace_dias(dias):
    """(ocupado, gris) hace <dias> días, o None si no hay mapa."""
    if dias not in _antes:
        viejo = mapa_en(historial, hace(ahora, dias))
        _antes[dias] = control(viejo[1], ukr)[2:] if viejo else None
    return _antes[dias]


def cambios(desde, hasta=0):
    """(avance ruso, recuperado por Ucrania) entre el mapa de hace <desde> días y el de hace <hasta>."""
    viejo, nuevo = hace_dias(desde), hace_dias(hasta)
    if viejo is None: return None, None
    # Solo lo que cambia de verdad: se descartan astillas de menos de 0,05 km² por redibujar el trazo.
    limpio = lambda g: unary_union([p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and km2(p) >= 0.05])
    return limpio(nuevo[0].difference(viejo[0])), limpio(viejo[0].difference(nuevo[0]).difference(nuevo[1]))


avance30, recuperado30 = cambios(30)
avance7, recuperado7 = cambios(7)
km = lambda g: 0 if g is None or g.is_empty else km2(g)
entero = lambda x: f'{round(x):,}'.replace(',', '.')
decimal = lambda x: f'{x:.1f}'.replace('.', ',')
fecha_larga = f'{ahora.day} de {MESES[ahora.month - 1]} de {ahora.year}'
fecha_corta = f'{ahora.day} {MESES[ahora.month - 1][:3]} {ahora.year}'
print('Ucrania', entero(km2(ukr)), 'ocupado', entero(km2(ocupado)), f"{100 * km2(ocupado) / SUPERFICIE_UCRANIA:.1f}%", 'gris', entero(km2(gris)),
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
escribir(REPO + '/ucrania.geojson', zonas, tolerancia=0.0003, minimo_km2=0.05)


# --- Últimos cambios, traducidos de los partes en inglés de DeepState ---
FRASES = [
    # Sujetos
    (r'The (?:Ukrainian )?(?:Armed|Defen[cs]e) Forces(?: of Ukraine)?', 'Ucrania'), (r'The enemy', 'Rusia'),
    # Verbos (de lo más largo a lo más corto)
    (r'(?:have |has )?regained control of the area near', 'recuperó el control de la zona de'),
    (r'(?:have |has )?regained control (?:of|near)', 'recuperó el control cerca de'),
    (r'(?:have |has )?cleared (?:an|the) area near', 'despejó una zona cerca de'),
    (r'(?:have |has )?(?:pushed back the enemy|pushed the enemy back|drove the enemy back|drove back the enemy)', 'hizo retroceder a Rusia'),
    (r'(?:have |has )?repelled the enemy', 'rechazó a Rusia'),
    (r'(?:have |has )?cleared positions in the vicinity of', 'despejó posiciones cerca de'),
    (r'regained control of areas near', 'recuperó el control de zonas cerca de'),
    (r'(?:have |has )?liberated', 'liberó'), (r'(?:have |has )?cleared', 'despejó'),
    (r'(?:has )?also advanced', 'también avanzó'), (r'(?:has )?occupied', 'ocupó'), (r'(?:has )?advanced into', 'avanzó hasta'), (r'(?:has )?advanced', 'avanzó'),
    (r'The (?:area|situation|frontline|front line) (near|in) (.+?) has been clarified', r'Se precisó el frente \1 \2'),
    (r'The area of enemy infiltration (?:on |to the )?(north|south|east|west) of (.+?) has been cl\w+', r'Se precisó la zona de infiltración rusa al \1 de \2'),
    (r'\bal north de\b', 'al norte de'), (r'\bal south de\b', 'al sur de'), (r'\bal east de\b', 'al este de'), (r'\bal west de\b', 'al oeste de'),
    (r'\btowards?\b', 'hacia'), (r',? as well as (?=near|in|cerca|en)', ' y también '),
    (r',? as well as sus alrededores', ', con sus alrededores'),
    (r'\bnear\b', 'cerca de'), (r'\binto\b', 'hasta'), (r'\bin\b', 'en'), (r',? and\b', ' y'),
]
INGLES = re.compile(r'\b(the|has|have|been|enemy|forces|area|situation|of|was|were|also|towards?|direction|near|advanced)\b', re.I)


def traducir(texto):
    """Traduce las fórmulas habituales; devuelve None si queda algo sin traducir."""
    lugares = []
    def guardar(m):
        nombre = html.unescape(m.group(1)).strip()
        # La ciudad de Zaporiyia nunca ha estado ocupada: los partes que la nombran así hablan de una aldea homónima.
        lugares.append(f'{nombre} (una aldea, no la ciudad)' if nombre in ('Zaporizhzhia', 'Zaporizhzhya') else nombre)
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


partes_ds = []
for h in reversed(historial):
    if h['createdAt'] < hace(ahora, 30) or len(partes_ds) >= 15: break
    en = h.get('descriptionEn') or ''
    es = traducir(en)
    p = punto(en)
    if not es: continue
    fecha = datetime.fromisoformat(h['createdAt'].replace('Z', '+00:00'))
    cambio = {'fecha': fecha.strftime('%Y-%m-%d'), 'texto': es, 'url': re.search(r'href="([^"]+)"', en).group(1) if 'href=' in en else 'https://deepstatemap.live/'}
    if p:  # algunos enlaces llevan coordenadas; otros, solo el id de la localidad en DeepState
        lon, lat = p
        cambio['encuadre'] = [round(lon - 0.12, 3), round(lat - 0.08, 3), round(lon + 0.12, 3), round(lat + 0.08, 3)]
    partes_ds.append(cambio)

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
                  'texto': texto, 'fuentes': [{'titulo': f'DeepState, {fecha_corta}', 'url': 'https://deepstatemap.live/'}], 'cambios': partes_ds})

textos = {t['id']: t for t in json.load(open('textos/ucrania.json'))}
for f in base.values():
    id_, es = f['properties']['id'], f['properties']['nombre']
    g = shape(f['geometry']).buffer(0)
    o, z = km2(g.intersection(ocupado)), km2(g.intersection(gris))
    if o < 5 and z < 5: continue
    pct = min(100 * o / km2(g), 100)
    # Con un decimal: redondeado a entero, Luhansk salía «100 %» sin estarlo.
    cifra = f'{decimal(pct)} % ocupado' if pct >= 0.1 else ('menos del 0,1 % ocupado' if o >= 1 else 'zona gris')
    if id_ == 'crimea': cifra = 'ocupada desde 2014'
    fila = {'id': id_, 'nombre': es, 'cifra': cifra, 'orden': -pct, 'geom': g}
    a = km2(g.intersection(avance30)) if avance30 else 0
    r = km2(g.intersection(recuperado30)) if recuperado30 else 0
    if id_ != 'crimea' and (a >= 1 or r >= 1):
        unos = lambda x: f'{"unos " if x >= 2 else ""}{entero(x)} km²'
        partes = ([f'Rusia ocupó {unos(a)}'] if a >= 1 else []) + ([f'Ucrania recuperó {unos(r)}'] if r >= 1 else [])
        textos.setdefault(id_, {})['novedad'] = f'Últimos 30 días: {" y ".join(partes)}.'
    if id_ != 'crimea':
        t = textos.get(id_, {})
        medida = f'Ocupados {entero(o)} de {entero(km2(g))} km²' + (f' y otros {entero(z)} en zona gris.' if z >= 1 else '.')
        fila.update({'texto': ' '.join(x for x in (medida, t.get('novedad'), t.get('texto')) if x), 'fuentes': t.get('fuentes', [])})
    filas.append(fila)
escribir_detalle('ucrania', filas)

# --- Ciudades, direcciones de ataque y ritmo ---
def a_kilometros(lon0, lat0):
    """Proyección plana centrada en un punto: a menos de 200 km el error es de unos metros."""
    kx, ky = 111.32 * math.cos(math.radians(lat0)), 111.2
    return lambda xy: (xy - [lon0, lat0]) * [kx, ky]


def distancia(p, zona):
    """Kilómetros de un punto a la zona; 0 si está dentro."""
    if zona.contains(p): return 0
    cerca = zona.intersection(p.buffer(4))
    return Point(0, 0).distance(transform(cerca, a_kilometros(p.x, p.y))) if not cerca.is_empty else None


ciudades = []
for c in json.load(open('fijos/ucrania-ciudades.json')):
    p = Point(c['lon'], c['lat'])
    d, antes = distancia(p, ocupado), hace_dias(30)
    estado = 'ocupada' if d == 0 else 'gris' if gris.contains(p) else 'ucrania'
    fila = {'nombre': c['nombre'], 'oblast': base[c['oblast']]['properties']['nombre'], 'lon': c['lon'], 'lat': c['lat'], 'estado': estado}
    if d is None: continue
    if estado != 'ocupada':
        fila['km'] = round(d, 1)
        a = distancia(p, antes[0]) if antes else None
        if a is not None: fila['km_30'] = round(a, 1)
    ciudades.append(fila)
ciudades.sort(key=lambda c: (c.get('km', -1), c['nombre']))

# DeepState numera sus flechas de 1 a 16 en el sentido de las agujas del reloj: la 4 mira al este y la 16, al norte.
ataques = []
for f in ultimo['map']['features']:
    m = re.search(r'icon=arrow_(\d+)', f['properties'].get('description') or '')
    if m and f['geometry']['type'] == 'Point':
        ataques.append({'lon': round(f['geometry']['coordinates'][0], 4), 'lat': round(f['geometry']['coordinates'][1], 4), 'rumbo': int(m.group(1)) * 22.5 % 360})

ritmo = []
for id_, desde, hasta in (('7', 7, 0), ('30', 30, 0), ('30-previos', 60, 30), ('365', 365, 0)):
    a, r = cambios(desde, hasta)
    if a is not None: ritmo.append({'id': id_, 'dias': desde - hasta, 'avance': round(km(a), 1), 'recuperado': round(km(r), 1)})

destino = AQUI.parents[1] / 'public' / 'data' / 'frente'
os.makedirs(destino, exist_ok=True)
with open(destino / 'ucrania.json', 'w') as fh:
    json.dump({'actualizado': ahora.strftime('%Y-%m-%dT%H:%M:%SZ'), 'km2': round(km2(ocupado)), 'pct': round(100 * km2(ocupado) / SUPERFICIE_UCRANIA, 1),
               'gris': round(km2(gris)), 'ritmo': ritmo, 'ciudades': ciudades, 'ataques': ataques}, fh, ensure_ascii=False, indent=1)
print('  frente:', len(ciudades), 'ciudades,', len(ataques), 'direcciones de ataque,', ritmo)
ucrania_historia.actualizar(ultimo, ahora, historial)

# --- Fecha, nota y fuente de las zonas en conflicts.json ---
conflictos = json.load(open(CONFLICTOS))
c = next(x for x in conflictos if x['id'] == 'ucrania')
c['zonas_actualizadas'] = ahora.strftime('%Y-%m-%d')
c['fuentes_zonas'] = [x for x in c['fuentes_zonas'] if 'deepstatemap' not in x['url']] + [{'titulo': f'DeepState, {fecha_corta}', 'url': 'https://deepstatemap.live/'}]
nota = (f'El resto del país está bajo control ucraniano. Territorio ocupado y zona gris según el mapa de DeepState del {fecha_larga}: '
        f'unos {entero(round(km2(ocupado), -2))} km² ocupados, el {decimal(100 * km2(ocupado) / SUPERFICIE_UCRANIA)} % del país, '
        f'y {entero(round(km2(gris), -1))} km² en zona gris.')
if avance30 is not None:
    nota += f' En los últimos 30 días Rusia ocupó unos {entero(km(avance30))} km² y Ucrania recuperó unos {entero(km(recuperado30))} km².'
c['nota_zonas'] = nota
with open(CONFLICTOS, 'w') as fh:
    json.dump(conflictos, fh, ensure_ascii=False, indent=2)
    fh.write('\n')
print(' ', nota)
