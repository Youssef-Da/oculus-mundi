"""Capa de fronteras disputadas: reúne regiones de las fichas de país (disputas.json) en public/data/capas/disputas.geojson."""
import json
from pathlib import Path

RAIZ = Path(__file__).parents[2]
DATOS = RAIZ / "public/data"
CAMPOS = ("nombre", "tipo", "controla", "reclama", "desde", "resumen", "fuentes", "encuadre")


def redondear(x):
    return round(x, 3) if isinstance(x, float) else [redondear(y) for y in x] if isinstance(x, list) else x


def main():
    lista = json.load(open(Path(__file__).with_name("disputas.json")))
    paises = {p["iso"]: p for p in json.load(open(DATOS / "paises.json"))}
    feats, geos = [], {}
    for clave in lista["regiones"]:
        iso, rid = clave.split("/")
        r = next((x for x in paises[iso]["regiones"] if x["id"] == rid), None)
        if not r:
            raise SystemExit(f"{clave}: no está en paises.json")
        geo = geos.setdefault(iso, json.load(open(DATOS / f"paises/{iso}.geojson")))
        g = next((f["geometry"] for f in geo["features"] if f["properties"]["region"] == rid), None)
        if not g:
            raise SystemExit(f"{clave}: sin geometría")
        p = {"id": f"{iso}-{rid}", "pais": iso, **{c: r[c] for c in CAMPOS if c in r}}
        feats.append({"type": "Feature", "properties": p, "geometry": {**g, "coordinates": redondear(g["coordinates"])}})
        feats.append({"type": "Feature", "properties": {"id": p["id"], "nombre": r["nombre"], "tipo": r["tipo"], "punto": True}, "geometry": {"type": "Point", "coordinates": r["centro"]}})
    for m in lista["maritimas"]:
        p = {k: v for k, v in m.items() if k != "centro"} | {"tipo": "maritima", "punto": True}
        feats.append({"type": "Feature", "properties": p, "geometry": {"type": "Point", "coordinates": m["centro"]}})
    salida = DATOS / "capas/disputas.geojson"
    salida.write_text(json.dumps({"type": "FeatureCollection", "features": feats}, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(len(lista["regiones"]) + len(lista["maritimas"]), "disputas,", salida.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
