import { describe, expect, it } from "vitest";
import { validateConflicts, validateZones } from "../scripts/lib/validate";
import { validateMedios, validateNombres } from "../scripts/lib/validate";
import type { Conflicto } from "../src/types";

const valido = (): Conflicto => ({
  id: "sudan",
  nombre: "Sudán",
  paises: ["Sudán"],
  centro: [30, 15],
  encuadre: [21, 8, 39, 23],
  intensidad: "alta",
  region: "africa",
  tipo: "guerra",
  resumen: "Guerra entre las SAF y las RSF.",
  facciones: [
    { id: "saf", nombre: "SAF", color: "#3b82f6" },
    { id: "rsf", nombre: "RSF", color: "#f59e0b" },
  ],
  terminos: "Sudan RSF",
  zonas_actualizadas: "2026-12-10",
  fuentes_zonas: [{ titulo: "Fuente", url: "https://example.org" }],
});

describe("validateConflicts", () => {
  it("acepta un conflicto válido", () => {
    expect(validateConflicts([valido()])).toEqual([]);
  });
  it("exige una región y un tipo válidos", () => {
    expect(validateConflicts([{ ...valido(), region: "luna" as never }]).join()).toMatch(/región/);
    expect(validateConflicts([{ ...valido(), tipo: undefined as never }]).join()).toMatch(/tipo/);
    expect(validateConflicts([{ ...valido(), region: "europa", tipo: "crimen" }])).toEqual([]);
  });
  it("rechaza ids duplicados", () => {
    expect(validateConflicts([valido(), valido()]).join()).toMatch(/duplicado/);
  });
  it("rechaza colores que no son #rrggbb", () => {
    const c = valido();
    c.facciones[0].color = "azul";
    expect(validateConflicts([c]).join()).toMatch(/color/);
  });
  it("rechaza encuadres invertidos", () => {
    const c = valido();
    c.encuadre = [39, 8, 21, 23];
    expect(validateConflicts([c]).join()).toMatch(/encuadre/);
    const d = valido();
    d.encuadre = [21, 23, 39, 8];
    expect(validateConflicts([d]).join()).toMatch(/encuadre/);
  });
  it("rechaza fechas de zonas inválidas", () => {
    const c = valido();
    c.zonas_actualizadas = "ayer";
    expect(validateConflicts([c]).join()).toMatch(/zonas_actualizadas/);
  });
  it("acepta nota_zonas opcional y rechaza una vacía", () => {
    const c = valido();
    c.nota_zonas = "Sin frente terrestre.";
    expect(validateConflicts([c])).toEqual([]);
    c.nota_zonas = " ";
    expect(validateConflicts([c]).join()).toMatch(/nota_zonas/);
  });
  it("rechaza paréntesis alrededor de un solo término (GDELT no los admite)", () => {
    const c = valido();
    c.terminos = "(Nigeria) (ISWAP OR bandits)";
    expect(validateConflicts([c]).join()).toMatch(/terminos/);
    c.terminos = 'Nigeria (ISWAP OR "Boko Haram")';
    expect(validateConflicts([c])).toEqual([]);
  });
  it("rechaza algo que no es una lista", () => {
    expect(validateConflicts({}).length).toBeGreaterThan(0);
  });
});

describe("validateZones", () => {
  const poligono = { type: "Polygon", coordinates: [[[30, 15], [31, 15], [31, 16], [30, 15]]] };
  it("acepta zonas de facciones conocidas", () => {
    const fc = { type: "FeatureCollection", features: [{ type: "Feature", properties: { faccion: "saf" }, geometry: poligono }] };
    expect(validateZones(valido(), fc)).toEqual([]);
  });
  it("rechaza facciones desconocidas", () => {
    const fc = { type: "FeatureCollection", features: [{ type: "Feature", properties: { faccion: "otra" }, geometry: poligono }] };
    expect(validateZones(valido(), fc).join()).toMatch(/facción/);
  });
  it("rechaza geometrías que no son polígonos", () => {
    const fc = { type: "FeatureCollection", features: [{ type: "Feature", properties: { faccion: "saf" }, geometry: { type: "Point", coordinates: [30, 15] } }] };
    expect(validateZones(valido(), fc).join()).toMatch(/geometría/);
  });
});

describe("validateMedios", () => {
  const ok = {
    canales: [{ url: "https://e.org/rss", idioma: "es" }, { url: "https://f.org/feed", idioma: "en", contexto: "Sudan" }],
    confianza: ["reuters.com"], por_conflicto: { palestina: ["wafa.ps"] }, bloqueados: ["jpost.com"],
  };
  it("acepta una lista correcta", () => {
    expect(validateMedios(ok)).toEqual([]);
  });
  it("rechaza dominios con protocolo, www o mayúsculas", () => {
    expect(validateMedios({ ...ok, confianza: ["https://reuters.com"] })).not.toEqual([]);
    expect(validateMedios({ ...ok, confianza: ["www.reuters.com"] })).not.toEqual([]);
    expect(validateMedios({ ...ok, confianza: ["Reuters.com"] })).not.toEqual([]);
  });
  it("rechaza un medio a la vez permitido y bloqueado", () => {
    expect(validateMedios({ ...ok, bloqueados: ["wafa.ps"] }).join()).toMatch(/wafa\.ps/);
  });
  it("rechaza una lista general vacía", () => {
    expect(validateMedios({ ...ok, confianza: [] })).not.toEqual([]);
  });
  it("rechaza canales sin https, repetidos, con otro idioma o con contexto vacío", () => {
    expect(validateMedios({ ...ok, canales: [] })).not.toEqual([]);
    expect(validateMedios({ ...ok, canales: [{ url: "http://e.org/rss", idioma: "es" }] })).not.toEqual([]);
    expect(validateMedios({ ...ok, canales: [ok.canales[0], ok.canales[0]] }).join()).toMatch(/repetido/);
    expect(validateMedios({ ...ok, canales: [{ url: "https://e.org/rss", idioma: "xx" }] })).not.toEqual([]);
    expect(validateMedios({ ...ok, canales: [{ url: "https://e.org/rss", idioma: "es", contexto: " " }] })).not.toEqual([]);
  });
});

describe("validateNombres", () => {
  const ok = { fuentes: [{ titulo: "Zochrot", url: "https://www.zochrot.org" }], lugares: [{ palestino: "Al-Majdal", actuales: ["Ashkelon"], lon: 34.57, lat: 31.67 }] };
  it("acepta una tabla correcta", () => {
    expect(validateNombres(ok)).toEqual([]);
  });
  it("rechaza lugares sin nombre palestino o sin nombres actuales", () => {
    expect(validateNombres({ ...ok, lugares: [{ palestino: "", actuales: ["X"], lon: 1, lat: 1 }] })).not.toEqual([]);
    expect(validateNombres({ ...ok, lugares: [{ palestino: "X", actuales: [], lon: 1, lat: 1 }] })).not.toEqual([]);
  });
  it("rechaza un nombre actual repetido en dos lugares", () => {
    const dos = { ...ok, lugares: [...ok.lugares, { palestino: "Isdud", actuales: ["Ashkelon"], lon: 34.6, lat: 31.8 }] };
    expect(validateNombres(dos).join()).toMatch(/Ashkelon/);
  });
});
