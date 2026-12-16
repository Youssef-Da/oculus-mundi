import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateConflicts, validateMedios, validateNombres, validateZones } from "../scripts/lib/validate";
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

  it("conflicts.json es válido", () => {
    expect(validateConflicts(conflictos)).toEqual([]);
  });

  it.each(conflictos.map((c) => [c.id, c] as const))("las zonas de %s son válidas", (id, c) => {
    const fichero = `public/data/zones/${id}.geojson`;
    expect(existsSync(fichero), `falta ${fichero}`).toBe(true);
    expect(validateZones(c, JSON.parse(readFileSync(fichero, "utf8")))).toEqual([]);
  });
});
