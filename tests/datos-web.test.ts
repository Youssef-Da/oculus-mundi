import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { datosWeb } from "../scripts/lib/datos-web";
import type { Conflicto, Pais, PaisIndice } from "../src/types";

const leer = <T>(f: string) => JSON.parse(readFileSync(`public/data/${f}`, "utf8")) as T;
const web = datosWeb("public/data");
const dato = <T>(f: string) => JSON.parse(web.get(f)!) as T;

describe("datosWeb", () => {
  it("los conflictos van enteros salvo los términos de búsqueda", () => {
    expect(dato("conflictos.json")).toEqual(leer<Conflicto[]>("conflicts.json").map(({ terminos: _, ...c }) => c));
  });
  it("cada conflicto lleva sus zonas sin cambios", () => {
    const zonas = dato<Record<string, unknown>>("zonas.json");
    for (const c of leer<Conflicto[]>("conflicts.json")) expect(zonas[c.id]).toEqual(leer(`zones/${c.id}.geojson`));
  });
  it("cada país del índice tiene su ficha íntegra", () => {
    const paises = leer<Pais[]>("paises.json");
    expect(dato<PaisIndice[]>("paises-indice.json").map((p) => p.iso)).toEqual(paises.map((p) => p.iso));
    for (const p of paises) expect(dato(`fichas/${p.iso}.json`)).toEqual(p);
  });
  it("los contornos para pulsar conservan todos los países y ninguno queda reducido a un punto", () => {
    type FC = { features: { properties: { iso: string }; geometry: { type: string; coordinates: number[][][] | number[][][][] } }[] };
    const toque = dato<FC>("paises-toque.geojson");
    expect(toque.features.length).toBe(leer<FC>("paises-contorno.geojson").features.length);
    for (const f of toque.features) {
      const puntos = new Set((f.geometry.coordinates.flat(f.geometry.type === "Polygon" ? 1 : 2) as unknown as number[][]).map(String));
      expect(puntos.size, f.properties.iso).toBeGreaterThan(2);
    }
  });
});
