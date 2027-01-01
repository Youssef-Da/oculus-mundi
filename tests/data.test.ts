import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateConflicts, validateMedios, validateNombres, validatePaises, validateZones } from "../scripts/lib/validate";
import { isosDe } from "../scripts/lib/paises";
import type { Conflicto } from "../src/types";

const ruta = "public/data/conflicts.json";

const conflictos: Conflicto[] = existsSync(ruta) ? JSON.parse(readFileSync(ruta, "utf8")) : [];

describe.runIf(existsSync(ruta))("datos reales de public/data", () => {

  it("medios.json es válido", () => {
    expect(validateMedios(JSON.parse(readFileSync("public/data/medios.json", "utf8")))).toEqual([]);
  });

  it("nombres-palestinos.json es válido", () => {
    expect(validateNombres(JSON.parse(readFileSync("public/data/nombres-palestinos.json", "utf8")))).toEqual([]);
  });

  it("cada país de conflicts.json se reconoce (con él se decide de qué conflicto es un suceso)", () => {
    expect(conflictos.flatMap((c) => c.paises).filter((p) => !isosDe(p).length)).toEqual([]);
  });

  it("conflicts.json es válido", () => {
    expect(validateConflicts(conflictos)).toEqual([]);
  });

  it.each(conflictos.map((c) => [c.id, c] as const))("las zonas de %s son válidas", (id, c) => {
    const fichero = `public/data/zones/${id}.geojson`;
    expect(existsSync(fichero), `falta ${fichero}`).toBe(true);
    expect(validateZones(c, JSON.parse(readFileSync(fichero, "utf8")))).toEqual([]);
  });

  it("paises.json es válido y cada país tiene sus regiones dibujadas", () => {
    const paises = JSON.parse(readFileSync("public/data/paises.json", "utf8"));
    expect(validatePaises(paises)).toEqual([]);
    for (const p of paises) {
      const fc = JSON.parse(readFileSync(`public/data/paises/${p.iso}.geojson`, "utf8"));
      const dibujadas = new Set(fc.features.map((f: any) => f.properties.region));
      for (const r of p.regiones) expect(dibujadas.has(r.id), `${p.iso}/${r.id}`).toBe(true);
    }
  });

  it.each(["ucrania", "palestina"])("detalle/%s.json tiene zonas con cifra y encuadre", (id) => {
    const d = JSON.parse(readFileSync(`public/data/detalle/${id}.json`, "utf8"));
    expect(d.length).toBeGreaterThan(5);
    for (const z of d) {
      expect(z.cifra).toMatch(/\S/);
      expect(z.encuadre[0]).toBeLessThan(z.encuadre[2]);
    }
  });

  it("los partes del frente de Ucrania están en español, fechados y con fuente", () => {
    const d = JSON.parse(readFileSync("public/data/detalle/ucrania.json", "utf8"));
    const cambios = d.flatMap((z: { cambios?: unknown[] }) => z.cambios ?? []);
    expect(cambios.length).toBeGreaterThan(0);
    for (const c of cambios) {
      expect(c.fecha).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(c.url).toMatch(/^https:\/\//);
      expect(c.texto).not.toMatch(/\b(the|enemy|has|have|near|advanced)\b/i);
      if (c.encuadre) expect(c.encuadre[0]).toBeLessThan(c.encuadre[2]);
    }
  });
});
