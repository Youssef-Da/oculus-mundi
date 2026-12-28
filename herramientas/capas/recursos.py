"""Recursos y dependencias por país, de datos abiertos. Escribe public/data/capas/recursos.json.

Uso: python herramientas/capas/recursos.py [MCS_Commodities_Data.csv]
 - Minerales: USGS, Mineral Commodity Summaries (dominio público). Sin argumento, se descarga la edición de 2026.
 - Petróleo, gas, carbón y trigo: Our World in Data (CC BY 4.0; Energy Institute, EIA y FAO).
 - Dependencia energética y peso de las materias primas: Banco Mundial (CC BY 4.0).
"""
import csv, io, json, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

SALIDA = Path(__file__).parents[2] / "public/data/capas/recursos.json"
USGS = "https://www.sciencebase.gov/catalog/file/get/69837e43b66b01367d7ec7c7?f=__disk__d3%2Fac%2F84%2Fd3ac8466552946c5e8caa2c2c6338d9e1aff655d"
F_USGS = {"titulo": "USGS, Mineral Commodity Summaries 2026", "url": "https://pubs.usgs.gov/publication/mcs2026"}
# id, nombre, capítulo del USGS, detalle, para qué sirve
MINERALES = [
    ("litio", "Litio", "LITHIUM", "Mine production", "Baterías de coches, móviles y redes eléctricas."),
    ("cobalto", "Cobalto", "COBALT", "Mine production", "Baterías y aleaciones de motores de avión."),
    ("tierras-raras", "Tierras raras", "RARE EARTHS", "Mine production", "Imanes de motores, aerogeneradores, radares y misiles."),
    ("grafito", "Grafito natural", "GRAPHITE (NATURAL)", "Mine production", "Ánodos de las baterías."),
    ("cobre", "Cobre", "COPPER", "Mine production", "Cables, motores y redes eléctricas."),
    ("niquel", "Níquel", "NICKEL", "Mine production", "Acero inoxidable y baterías."),
    ("wolframio", "Wolframio", "TUNGSTEN", "Mine production", "Herramientas de corte y munición perforante."),
    ("fosfatos", "Fosfatos", "PHOSPHATE ROCK", "Mine production", "Fertilizantes: sin ellos no hay cosechas a gran escala."),
]
OWID = [
    ("petroleo", "Petróleo", "oil-production-by-country", "Transporte, química y calefacción."),
    ("gas", "Gas natural", "gas-production-by-country", "Electricidad, calefacción y fertilizantes."),
    ("carbon", "Carbón", "coal-production-by-country", "Electricidad y acero."),
    ("trigo", "Trigo", "wheat-production", "La base del pan en Oriente Medio, el norte de África y Europa."),
]
WB = [
    ("dependencia", "Dependencia energética", "EG.IMP.CONS.ZS", "Parte de la energía que un país consume y tiene que importar. Un valor negativo es de un exportador."),
    ("rentas", "Peso de las materias primas", "NY.GDP.TOTL.RT.ZS", "Rentas del petróleo, el gas, el carbón, los minerales y los bosques, en % del PIB: cuánto vive un país de lo que extrae."),
]
NOMBRES = {"Congo (Kinshasa)": "CD", "Congo (Brazzaville)": "CG", "Burma": "MM", "Russia": "RU", "Turkey": "TR", "Vietnam": "VN", "Iran": "IR", "Korea, North": "KP",
           "North Korea": "KP", "Korea, Republic of": "KR", "Republic of Korea": "KR", "Egypt": "EG", "Laos": "LA", "Czechia": "CZ", "Syria": "SY", "Slovakia": "SK", "Kyrgyzstan": "KG",
           "New Caledonia": "NC", "Venezuela": "VE", "Congo": "CG", "Greenland": "GL"}


def bajar(url):
    r = urllib.request.Request(url, headers={"User-Agent": "oculus-mundi"})
    return urllib.request.urlopen(r, timeout=60).read()


def numero(t):
    t = t.replace(",", "").strip()
    try:
        return float(t)
    except ValueError:
        return None  # «—», «NA», «W» (reservado) o «Less than ½ unit»


def cuotas(valores, total):
    return {iso: round(100 * v / total, 1) for iso, v in sorted(valores.items(), key=lambda x: -x[1]) if 100 * v / total >= 0.1}


def main():
    with ThreadPoolExecutor(8) as p:
        paises = p.submit(bajar, "https://api.worldbank.org/v2/country?format=json&per_page=400")
        usgs = p.submit(lambda: open(sys.argv[1], "rb").read() if len(sys.argv) > 1 else bajar(USGS))
        ow = [p.submit(bajar, f"https://ourworldindata.org/grapher/{s}.csv?csvType=filtered&useColumnShortNames=true&tab=map") for _, _, s, _ in OWID]
        wb = [p.submit(bajar, f"https://api.worldbank.org/v2/country/all/indicator/{i}?format=json&mrnev=1&per_page=400") for _, _, i, _ in WB]
    lista = [c for c in json.loads(paises.result())[1] if c["region"]["value"] != "Aggregates"]
    iso2 = {c["id"]: c["iso2Code"].lower() for c in lista} | {"TWN": "tw", "OWID_KOS": "xk", "XKX": "xk"}
    porNombre = {c["name"]: c["iso2Code"].lower() for c in lista} | {k: v.lower() for k, v in NOMBRES.items()} | {"Taiwan": "tw"}
    out = []

    for (id_, nombre, slug, uso), f in zip(OWID, ow):
        filas = list(csv.reader(io.StringIO(f.result().decode())))[1:]
        v = {iso2[r[1]]: float(r[3]) for r in filas if r[1] in iso2 and r[3] and float(r[3]) > 0}
        mundo = next((float(r[3]) for r in filas if r[1] == "OWID_WRL"), sum(v.values()))
        anio = max(int(r[2]) for r in filas)
        out.append({"id": id_, "nombre": nombre, "clase": "produccion", "uso": uso, "anio": anio, "valores": cuotas(v, mundo),
                    "fuente": {"titulo": "Our World in Data", "url": f"https://ourworldindata.org/grapher/{slug}"}})

    filas = [r for r in csv.DictReader(io.StringIO(usgs.result().decode("latin-1"))) if "World" in r["Section"] and r["Year"] == "2025"]
    for id_, nombre, capitulo, detalle, uso in MINERALES:
        v, mundo = {}, None
        for r in filas:
            if r["MCS chapter"].strip() != capitulo or not r["Statistics_detail"].startswith(detalle):
                continue
            n = numero(r["Value"])
            pais = r["Country"].strip()
            if pais.startswith("World total"):
                mundo = n or mundo
            elif n and not pais.startswith("Other"):
                if pais not in porNombre:
                    raise SystemExit(f"{nombre}: país sin código: {pais}")
                v[porNombre[pais]] = n
        out.append({"id": id_, "nombre": nombre, "clase": "produccion", "uso": uso, "anio": 2025, "valores": cuotas(v, mundo or sum(v.values())), "fuente": F_USGS})

    for (id_, nombre, ind, uso), f in zip(WB, wb):
        filas = [r for r in json.loads(f.result())[1] if r["countryiso3code"] in iso2 and int(r["date"]) >= 2018]
        out.append({"id": id_, "nombre": nombre, "clase": id_, "uso": uso, "anio": max(int(r["date"]) for r in filas),
                    "valores": {iso2[r["countryiso3code"]]: round(r["value"], 1) for r in sorted(filas, key=lambda r: -r["value"])},
                    "fuente": {"titulo": "Banco Mundial", "url": f"https://data.worldbank.org/indicator/{ind}"}})
    SALIDA.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
    for r in out:
        print(r["id"], r["anio"], len(r["valores"]), list(r["valores"].items())[:5])


if __name__ == "__main__":
    main()
