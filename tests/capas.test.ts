import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { actualizarCapas, avionesMilitares, avisosEASA, juntarSanciones, paisDeAvion, sancionesOFAC, sancionesUE, transitos, URL_EASA, URL_MILITARES, URL_OFAC, URL_TRANSITOS, URL_UE } from "../scripts/lib/capas";
import { juntarBarcos } from "../src/lib/ais";
import { alternarCapa, colorRecurso, CORTES, fichaCable, fichaEstrecho, fichaRecursos, fichaSanciones, hashCapas, leerHashCapas } from "../src/lib/capas";
import type { CapaId, Estrechos, Incidente, Recurso } from "../src/types";

const leer = <T>(f: string) => JSON.parse(readFileSync(`public/data/capas/${f}`, "utf8")) as T;
const ahora = new Date("2026-12-28T20:00:00Z");

const regimen = (id: number, code: string | null, tipos: number[], quien = "EU", suspendidos: number[] = []) => ({
  id, amendment: 1791756000, adopted_by: { data: { title: quien } }, country: { data: code ? { code } : [] },
  measures: { data: [...tipos.map((t) => ({ suspend: false, type: { data: { id: t } } })), ...suspendidos.map((t) => ({ suspend: true, type: { data: { id: t } } }))] },
});
const relleno = Array.from({ length: 20 }, (_, i) => regimen(900 + i, null, [6]));
const ue = (...r: ReturnType<typeof regimen>[]) => sancionesUE({ data: [...r, ...relleno] });

describe("sanciones", () => {
  it("clasifica por la medida más dura y no cuenta las suspendidas ni las reclamaciones", () => {
    const r = ue(regimen(1, "AF", [4, 6, 18], "UN"), regimen(59, "GT", [6, 18]), regimen(26, "RU", [4, 6, 14, 26, 41, 55, 61]), regimen(27, "RS", [17]), regimen(42, "ML", [6], "EU", [4]));
    expect(r.map((x) => [x.iso, x.nivel])).toEqual([["af", "armas"], ["gt", "personas"], ["ru", "economicas"], ["ml", "personas"]]);
    expect(r[0].regimen.de).toEqual(["ONU"]);
  });
  it("las medidas por ocupar Ucrania son contra Rusia, no contra Ucrania", () => {
    expect(ue(regimen(37, "UA", [14, 20]))[0]).toMatchObject({ iso: "ru", nivel: "economicas" });
  });
  it("vetar la compra de armas a un país no es un embargo de armas contra él", () => {
    expect(ue(regimen(32, "SY", [3, 6, 18]))[0].nivel).toBe("personas");
  });
  it("una respuesta vacía o cambiada se rechaza", () => {
    expect(() => sancionesUE({ data: [] })).toThrow();
    expect(() => sancionesOFAC("<html>Access Denied</html>")).toThrow();
  });
  it("lee los programas de la OFAC con su fecha y se queda con el nivel más duro", () => {
    const filas = ["Cuba Sanctions", "Iran Sanctions", "Libya Sanctions", "Somalia Sanctions", "Belarus Sanctions", "North Korea Sanctions", "Mali-Related Sanctions", "Venezuela-Related Sanctions", "Iraq-Related Sanctions", "Yemen-related Sanctions"];
    const r = sancionesOFAC(`<h2>Active Sanctions Programs</h2><table>${filas.map((f) => `<tr><td><a>${f}</a></td><td>Dec 18, 2026</td></tr>`).join("")}</table>`);
    expect(r).toHaveLength(10);
    expect(r[0].regimen.fecha).toBe("2026-12-18");
    const s = juntarSanciones([...ue(regimen(17, "IR", [6, 18])), ...r], ahora);
    expect(s.paises.ir.nivel).toBe("embargo");
    expect(s.paises.ir.regimenes).toHaveLength(2);
    expect(fichaSanciones("ir", "Irán", s)!.secciones[0].items).toHaveLength(2);
    expect(fichaSanciones("fr", "Francia", s)).toBeNull();
  });
});

const fila = (zona: string, numero: string, hasta: string, estado = "Active") =>
  `<tr><td>28/12/2026 </td><td>N/A </td><td>${hasta} </td><td><div class="cz-title">${zona}</div><div class="czib_number">${numero}</div><div class="cz-status cz-status-${estado}">${estado}</div></td><td><a href="/en/domains/air-operations/czibs/x-1">v</a></td></tr>`;

describe("espacio aéreo", () => {
  it("lee solo los boletines en vigor, con sus países y fechas", () => {
    const a = avisosEASA(fila("Airspace of South Sudan", "CZIB-1", "04/01/2027") + fila("Airspace of Iran", "CZIB-2", "01/01/2026", "Withdrawn") + fila("Airspace of Atlantis", "CZIB-3", "31/01/2027"));
    expect(a.map((x) => [x.zona, x.paises, x.desde, x.hasta])).toEqual([["Sudán del Sur", ["ss"], "2026-12-28", "2027-01-04"], ["Atlantis", [], "2026-12-28", "2027-01-31"]]);
    expect(() => avisosEASA("<p>nada</p>")).toThrow();
  });
  it("descarta los aviones en tierra o con la posición vieja", () => {
    const base = { hex: "ae1234", lat: 1, lon: 2, alt_baro: 1000, track: 90, t: "C17", flight: "RCH1 " };
    const r = avionesMilitares({ ac: [base, { ...base, alt_baro: "ground" }, { ...base, seen_pos: 300 }, { ...base, hex: "~ae1234" }] });
    expect(r).toHaveLength(2);
    expect(r.map((a) => a.pais)).toEqual(["us", null]);
    expect(paisDeAvion("340001")).toBe("es");
  });
});

const csv = () => {
  const l = ["date,hormuz_total,hormuz_tanker,hormuz_cargo,bab_el_mandeb_total,bab_el_mandeb_tanker,suez_total,cape_of_good_hope_total"];
  for (let t = Date.UTC(2023, 0, 1); t <= Date.UTC(2024, 11, 31); t += 86_400_000) l.push(`${new Date(t).toISOString().slice(0, 10)},${t >= Date.UTC(2024, 11, 25) ? 10 : 100},5,1,50,20,70,40`);
  return l.join("\n");
};
it("compara la última semana de los estrechos con 2023 y rechaza huecos", () => {
  const t = transitos(csv());
  expect(t.hasta).toBe("2024-12-31");
  expect(t.pasos.ormuz).toMatchObject({ media7: 10, base: 100, petroleros7: 5 });
  expect(t.pasos.ormuz.semanas.at(-1)).toBe(10);
  expect(() => transitos(csv().replace("2024-12-30,10", "2024-12-30,x"))).toThrow(/huecos/);
  const e = leer<Estrechos>("estrechos.json");
  const f = fichaEstrecho(e.estrechos.find((x) => x.id === "ormuz")!, e, t);
  expect(f.secciones[0].filas).toContainEqual(["Diferencia", "−90 %"]);
});

it("si una fuente falla se conserva lo publicado, salvo los aviones, que caducan", async () => {
  const escritos = new Map<string, any>();
  const publicado: Record<string, unknown> = {
    "capas/sanciones.json": { actualizado: "ayer", paises: {} },
    "capas/aire.json": { hora: "ayer", militares: [{}], cielos: [{}], avisos: [{ zona: "Irán", paises: ["ir"], hasta: "2027-01-31" }, { zona: "Cuba", paises: ["cu"], hasta: "2026-12-27" }], avisos_leidos: "ayer" },
  };
  await actualizarCapas({
    pedir: async (u) => {
      if (u === URL_TRANSITOS) return new Response(csv());
      if (u === URL_UE) return new Response(JSON.stringify({ data: relleno }));
      throw new Error("sin red");
    },
    previo: async (r) => (publicado[r] ?? null) as never,
    escribir: (r, d) => escritos.set(r, d),
    now: ahora,
    log: vi.fn(),
  });
  // La UE responde y la OFAC no: no se publica una lista a medias.
  expect(escritos.get("capas/sanciones.json").actualizado).toBe("ayer");
  expect(escritos.get("capas/transitos.json").hasta).toBe("2024-12-31");
  const aire = escritos.get("capas/aire.json");
  expect(aire).toMatchObject({ hora: null, militares: [], cielos: [], avisos_leidos: "ayer" });
  expect(aire.avisos.map((a: { zona: string }) => a.zona)).toEqual(["Irán"]);
  expect([URL_EASA, URL_OFAC, URL_MILITARES].every((u) => u.startsWith("https://"))).toBe(true);
});

describe("capas en la dirección de la página", () => {
  it("ida y vuelta, sin capas inventadas ni dos que coloreen países", () => {
    const activas = new Set<CapaId>(["cables", "recursos"]);
    expect(hashCapas(activas, "litio")).toBe("#capas=cables,recursos:litio");
    expect(leerHashCapas("capas=cables,recursos:litio")).toEqual({ activas, recurso: "litio" });
    expect(leerHashCapas("capas=xx,sanciones,recursos:gas")!.activas).toEqual(new Set(["recursos"]));
    expect(leerHashCapas("ucrania")).toBeNull();
    expect(hashCapas(new Set(), "litio")).toBe("");
  });
  it("sanciones y recursos se sustituyen; las demás se suman", () => {
    expect(alternarCapa(new Set(["sanciones", "cables"]), "recursos")).toEqual(new Set(["cables", "recursos"]));
    expect(alternarCapa(new Set(["cables"]), "cables").size).toBe(0);
  });
});

it("los barcos parados, mudos o sin datos no salen", () => {
  const p = (mmsi: number, sog: number, hace = 0) => ({ mmsi, geometry: { coordinates: [20, 58] as [number, number] }, properties: { sog, cog: 360, timestampExternal: ahora.getTime() - hace } });
  const r = juntarBarcos([p(1, 9), p(2, 0.1), p(3, 102.3), p(4, 9, 3600_000)], [{ mmsi: 1, name: "NOVIK ", shipType: 83 }], ahora.getTime());
  expect(r).toHaveLength(1);
  expect(r[0]).toMatchObject({ nombre: "NOVIK", tipo: "petrolero", rumbo: 0 });
});

describe("datos de public/data/capas", () => {
  const isos = new Set((JSON.parse(readFileSync("public/data/paises.json", "utf8")) as { iso: string }[]).map((p) => p.iso));
  const enMundo = ([x, y]: number[]) => Math.abs(x) <= 181 && Math.abs(y) <= 90;

  it("cables con id único, coordenadas válidas y sin restos de los retirados", () => {
    const fs = leer<any>("cables.geojson").features;
    expect(fs.length).toBeGreaterThan(80);
    expect(new Set(fs.map((f: any) => f.properties.id)).size).toBe(fs.length);
    for (const f of fs) {
      expect(["real", "esquema"]).toContain(f.properties.trazado);
      expect(f.properties.nombre).not.toMatch(/^(TAT ?\d|PTAT|CANTAT)/);
      expect(f.geometry.coordinates.flat().every(enMundo), f.properties.id).toBe(true);
    }
  });
  it("incidentes y estrechos con fecha, lugar y fuente", () => {
    const inc = leer<Incidente[]>("incidentes.json");
    for (const i of inc) {
      expect(i.fecha).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(enMundo(i.centro) && i.fuentes.every((f) => f.url.startsWith("https://")) && i.fuentes.length > 0, i.id).toBe(true);
    }
    const e = leer<Estrechos>("estrechos.json");
    for (const x of e.estrechos) expect(x.petroleo?.length ?? e.trimestres.length, x.id).toBe(e.trimestres.length);
    const aae = leer<any>("cables.geojson").features.find((f: any) => f.properties.id === "aae-1").properties;
    expect(fichaCable(aae, inc).secciones.at(-1)!.titulo).toBe("Incidentes");
  });
  it("disputas al día con las fichas de país", () => {
    const paises = JSON.parse(readFileSync("public/data/paises.json", "utf8")) as { iso: string; regiones: { id: string; resumen: string; controla: string }[] }[];
    for (const f of leer<any>("disputas.geojson").features) {
      const p = f.properties;
      if (!p.pais) continue;
      const r = paises.find((x) => x.iso === p.pais)!.regiones.find((x) => `${p.pais}-${x.id}` === p.id);
      // Si falla: python herramientas/capas/disputas.py
      expect([p.resumen, p.controla], p.id).toEqual([r?.resumen, r?.controla]);
    }
  });
  it("recursos con porcentajes posibles y países conocidos", () => {
    const rs = leer<Recurso[]>("recursos.json");
    for (const r of rs) {
      const v = Object.entries(r.valores);
      expect(v.length, r.id).toBeGreaterThan(5);
      if (r.clase !== "produccion") continue;
      expect(v.reduce((t, [, x]) => t + x, 0), r.id).toBeLessThanOrEqual(101);
      for (const [iso] of v) expect(isos.has(iso) || iso === "nc" || iso === "gl", `${r.id}/${iso}`).toBe(true);
    }
    expect(colorRecurso("produccion", 74)).not.toBe(colorRecurso("produccion", 10));
    expect(CORTES.dependencia).toHaveLength(5);
    expect(fichaRecursos("cd", "RD Congo", rs, "cobalto")!.secciones[0].barras![0].etiqueta).toBe("Cobalto (1.º)");
  });
});
