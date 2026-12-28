"""Cables submarinos: trazados reales de OpenStreetMap y los estratégicos que le faltan, como esquema.

Uso: python herramientas/capas/cables.py [respuesta-overpass.json]
Sin argumento, consulta Overpass. Escribe public/data/capas/cables.geojson.

Los datos de TeleGeography (submarinecablemap.com) son mejores, pero su geometría es de pago: no se copian aquí.
"""
import json, math, re, sys, urllib.parse, urllib.request
from pathlib import Path

AQUI = Path(__file__).parent
SALIDA = AQUI.parents[1] / "public/data/capas/cables.geojson"
CONSULTA = """[out:json][timeout:50];(
way["communication"="line"]["submarine"="yes"];way["communication"="line"]["location"="underwater"];
way["communication"="cable"]["submarine"="yes"];way["telecom"="line"]["submarine"="yes"];way["man_made"="submarine_cable"];);out tags geom qt;"""
# Fuera de servicio, aunque OpenStreetMap aún los dibuje.
RETIRADOS = re.compile(
    r"^(PTAT|TAT ?-?\d|CANTAT|Gemini|SEA[- ]ME[- ]WE ?-?[23]|ARIANE|UK-Germany 5|UK-Spain 4|RIOJA|BARMAR|EURAFRICA|Pacific Caribbean|"
    r"ODIN|REMBRANDT|F-ALGER|F-LYBIE|DIDON2|TAGIDE|AMERICAS 1|Flag Atlantic Interlink|BRUS$)", re.I)
CORREGIR = {"Souh America-1": "South America-1", "SAm 1": "South America-1", "Hugo": "HUGO", "H2HE": "H2H Express", "AMERICAS2-D": "AMERICAS 2", "AMERICAS2-L": "AMERICAS 2", "SHEFA-2 Seg5": "SHEFA-2", "Lanis 1": "Lanis", "Lanis-2": "Lanis", "Lanis 3": "Lanis"}
MIN_KM = 60


def pedir():
    cuerpo = urllib.parse.urlencode({"data": CONSULTA}).encode()
    r = urllib.request.Request("https://overpass-api.de/api/interpreter", cuerpo, {"User-Agent": "oculus-mundi", "Accept": "*/*"})
    return json.load(urllib.request.urlopen(r, timeout=60))


def km(linea):
    total = 0
    for (x1, y1), (x2, y2) in zip(linea, linea[1:]):
        a = math.sin(math.radians(y2 - y1) / 2) ** 2 + math.cos(math.radians(y1)) * math.cos(math.radians(y2)) * math.sin(math.radians(x2 - x1) / 2) ** 2
        total += 12742 * math.asin(math.sqrt(a))
    return total


def simplificar(p, tol=0.012):
    """Douglas-Peucker sin recursión."""
    guardar, pila = {0, len(p) - 1}, [(0, len(p) - 1)]
    while pila:
        i, j = pila.pop()
        (x1, y1), (x2, y2) = p[i], p[j]
        largo, peor, k = math.hypot(x2 - x1, y2 - y1), 0, 0
        for n in range(i + 1, j):
            x, y = p[n]
            d = abs((x2 - x1) * (y1 - y) - (x1 - x) * (y2 - y1)) / largo if largo else math.hypot(x - x1, y - y1)
            if d > peor:
                peor, k = d, n
        if peor > tol:
            guardar.add(k)
            pila += [(i, k), (k, j)]
    return [[round(c, 3) for c in p[n]] for n in sorted(guardar)]


def base(nombre):
    """Un cable y sus tramos son el mismo: «Atlantic Crossing 1 (AC1)Seg.C» → «Atlantic Crossing 1 (AC1)»."""
    return re.sub(r"[\s,-]*(\bSeg(ment)?\b\.?|\bS\d|\bPhase\b).*$", "", nombre, flags=re.I).strip() or nombre


def curva(a, b, n=24):
    """Círculo máximo entre dos puntos, para que los tramos largos del esquema no crucen el globo en recta."""
    v = lambda p: (math.cos(math.radians(p[1])) * math.cos(math.radians(p[0])), math.cos(math.radians(p[1])) * math.sin(math.radians(p[0])), math.sin(math.radians(p[1])))
    A, B = v(a), v(b)
    w = math.acos(max(-1, min(1, sum(x * y for x, y in zip(A, B)))))
    if w < 0.12:
        return [a, b]
    puntos = []
    for i in range(n + 1):
        s, t = math.sin((1 - i / n) * w) / math.sin(w), math.sin(i / n * w) / math.sin(w)
        x, y, z = (s * p + t * q for p, q in zip(A, B))
        puntos.append([round(math.degrees(math.atan2(y, x)), 2), round(math.degrees(math.asin(z)), 2)])
    return puntos


def main():
    datos = json.load(open(sys.argv[1])) if len(sys.argv) > 1 else pedir()
    estr = json.load(open(AQUI / "estrategicos.json"))
    propios = re.compile("|".join(re.escape(c["nombre"].split(" (")[0]) for c in estr["cables"]) + r"|^EIG|^SMW", re.I)
    grupos = {}
    for e in datos["elements"]:
        t = e["tags"]
        nombre = t.get("name") or t.get("seamark:cable_submarine:name") or t.get("seamark:name")
        fuera = t.get("disused") == "yes" or t.get("abandoned") == "yes" or t.get("seamark:cable_submarine:status") in ("disused", "not_in_use")
        if not nombre or fuera or "power" in t or t.get("seamark:cable_submarine:category") == "power" or RETIRADOS.match(nombre) or propios.search(nombre):
            continue
        # Tramos sueltos cuyo nombre no dice de qué cable son.
        if re.match(r"^(segment|cable|submarine|unknown|telecom)\b|^S\d|^SEA ME WE-H|^FNAL$", nombre, re.I):
            continue
        g = grupos.setdefault(CORREGIR.get(base(nombre), base(nombre)), {"tags": {}, "lineas": []})
        g["tags"] = {**t, **g["tags"]}
        g["lineas"].append([[p["lon"], p["lat"]] for p in e["geometry"]])
    feats = []
    for nombre, g in sorted(grupos.items()):
        largo = sum(km(l) for l in g["lineas"])
        if largo < MIN_KM:
            continue
        t = g["tags"]
        p = {"id": re.sub(r"[^a-z0-9]+", "-", nombre.lower()).strip("-"), "nombre": nombre, "trazado": "real"}
        if t.get("operator"):
            p["operador"] = t["operator"]
        if re.match(r"^\d{4}", t.get("start_date", "")):
            p["servicio"] = t["start_date"][:4]
        if t.get("wikipedia", "").count(":") == 1:
            idioma, titulo = t["wikipedia"].split(":")
            p["url"], p["fuente"] = f"https://{idioma}.wikipedia.org/wiki/{urllib.parse.quote(titulo.replace(' ', '_'))}", "Wikipedia"
        feats.append({"type": "Feature", "properties": p, "geometry": {"type": "MultiLineString", "coordinates": [simplificar(l) for l in g["lineas"] if len(l) > 1]}})
    reales = len(feats)
    for c in estr["cables"]:
        p = {k: v for k, v in c.items() if k not in ("rutas", "wiki")} | {"trazado": "esquema"}
        if "wiki" in c:
            p["url"], p["fuente"] = f"https://en.wikipedia.org/wiki/{c['wiki']}", "Wikipedia"
        lineas = []
        for ruta in c["rutas"]:
            # Los cables que comparten corredor se separan un poco para que se puedan pulsar.
            d = (estr["cables"].index(c) - 7) * 0.05
            nodos = [[estr["nodos"][n][0] + d * 0.6, estr["nodos"][n][1] + d * 0.6] for n in ruta]
            linea = [nodos[0]]
            for a, b in zip(nodos, nodos[1:]):
                linea += curva(a, b)[1:]
            lineas.append([[round(x, 2), round(y, 2)] for x, y in linea])
        feats.append({"type": "Feature", "properties": p, "geometry": {"type": "MultiLineString", "coordinates": lineas}})
    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    SALIDA.write_text(json.dumps({"type": "FeatureCollection", "features": feats}, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"{reales} cables reales y {len(feats) - reales} esquemas, {SALIDA.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
