import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { zipSync, strToU8 } from "fflate";
import { beforeEach, describe, expect, it } from "vitest";
import { runUpdate } from "../scripts/update-data";
import type { Conflicto, Evento } from "../src/types";

const now = new Date("2026-12-16T13:10:00Z");
const conflicto: Conflicto = {
  id: "sudan", nombre: "Sudán", paises: ["Sudán"], centro: [30, 15], encuadre: [21, 8, 39, 23],
  intensidad: "alta", region: "africa", tipo: "guerra", resumen: "r", facciones: [{ id: "saf", nombre: "SAF", color: "#3b82f6" }],
  terminos_gdelt: "Sudan RSF", zonas_actualizadas: "2026-12-10", fuentes_zonas: [{ titulo: "f", url: "https://e.org" }],
};

function filaCsv(id: string): string {
  const c = new Array(61).fill("");
  Object.assign(c, { 0: id, 6: "A", 25: "1", 51: "4", 26: "190", 28: "19", 52: "Jartum", 53: "SU", 56: "15.5", 57: "32.5", 59: "20261216130000", 60: `https://e.org/${id}` });
  return c.join("\t");
}
const zip = (txt: string) => zipSync({ "x.export.CSV": strToU8(txt) });
const LAST = "1 a http://data.gdeltproject.org/gdeltv2/20261216130000.export.CSV.zip\n";
const NOTICIAS = JSON.stringify({ articles: [{ url: "https://e.org/n", title: "Titular", seendate: "20261216T050000Z", domain: "e.org", language: "Spanish" }] });
const LIMITE = "Please limit requests to one every 5 seconds";

type Rutas = Record<string, () => Response>;
const falso = (rutas: Rutas): typeof fetch =>
  (async (input: RequestInfo | URL) => {
    const url = String(input);
    const clave = Object.keys(rutas).find((k) => url.includes(k));
    return clave ? rutas[clave]() : new Response("no", { status: 404 });
  }) as typeof fetch;

const bin = (b: Uint8Array) => () => new Response(b as BodyInit);
const txt = (t: string, status = 200) => () => new Response(t, { status });

let dataDir: string, outDir: string;
beforeEach(() => {
  dataDir = mkdtempSync(join(tmpdir(), "om-"));
  outDir = join(dataDir, "live");
  writeFileSync(join(dataDir, "conflicts.json"), JSON.stringify([conflicto]));
  writeFileSync(join(dataDir, "medios.json"), JSON.stringify({ confianza: ["e.org"], por_conflicto: {}, bloqueados: ["malo.org"] }));
});
const leer = (f: string) => JSON.parse(readFileSync(join(outDir, f), "utf8"));
const opts = (f: typeof fetch, prevBase: string | null = "https://prev.test") => ({ fetch: f, now, prevBase, outDir, dataDir, delayMs: 0, reintentoMs: 0 });

describe("runUpdate", () => {
  it("camino feliz: escribe eventos, noticias y meta", async () => {
    const meta = await runUpdate(opts(falso({
      "lastupdate.txt": txt(LAST),
      "130000.export": bin(zip(filaCsv("1"))),
      "124500.export": bin(zip(filaCsv("2"))),
      "123000.export": bin(zip(filaCsv("1"))),
      "121500.export": bin(zip("")),
      "api.gdeltproject.org": txt(NOTICIAS),
      "prev.test/data/live/events.json": txt("[]"),
    })));
    expect(meta.ok).toBe(true);
    expect(meta.actualizado).toBe(now.toISOString());
    const evs: Evento[] = leer("events.json");
    expect(evs).toHaveLength(1);
    expect(evs[0]).toMatchObject({ id: "15.50,32.50,combate,20261216", n: 2, pais: "sd", conflicto: "sudan" });
    expect(meta.eventos_72h).toBe(2);
    expect(meta.eventos_24h).toBe(2);
    expect(leer("news/sudan.json")[0].titulo).toBe("Titular");
    expect(leer("meta.json")).toEqual(meta);
  });

  it("pide los ficheros perdidos desde la última actualización publicada", async () => {
    const pedidas: string[] = [];
    const base = falso({
      "lastupdate.txt": txt(LAST),
      ".export.CSV.zip": bin(zip("")),
      "api.gdeltproject.org": txt(NOTICIAS),
      "prev.test/data/live/meta.json": txt(JSON.stringify({ actualizado: "2026-12-16T11:10:00Z" })),
    });
    const espia = (async (u: RequestInfo | URL, i?: RequestInit) => {
      pedidas.push(String(u));
      return base(u, i);
    }) as typeof fetch;
    await runUpdate(opts(espia));
    expect(pedidas.filter((u) => u.endsWith(".export.CSV.zip"))).toHaveLength(8);
  });

  it("si los eventos publicados son del formato antiguo, recupera 24 h enteras", async () => {
    const pedidas: string[] = [];
    const viejos = [{ id: "1", fecha: "2026-12-16T12:00:00.000Z", lat: 1, lon: 1, codigo: "190", lugar: "", actores: "", url: "", conflicto: "sudan" }];
    const base = falso({
      "lastupdate.txt": txt(LAST),
      ".export.CSV.zip": bin(zip("")),
      "api.gdeltproject.org": txt(NOTICIAS),
      "prev.test/data/live/events.json": txt(JSON.stringify(viejos)),
      "prev.test/data/live/meta.json": txt(JSON.stringify({ actualizado: "2026-12-16T12:10:00Z", eventos_hasta: "2026-12-16T12:00:00Z" })),
    });
    const espia = (async (u: RequestInfo | URL, i?: RequestInit) => {
      pedidas.push(String(u));
      return base(u, i);
    }) as typeof fetch;
    await runUpdate(opts(espia));
    expect(pedidas.filter((u) => u.endsWith(".export.CSV.zip"))).toHaveLength(96);
  });

  it("no vuelve a sumar los ficheros de GDELT ya contados", async () => {
    const pedidas: string[] = [];
    const previo: Evento[] = [{ id: "15.50,32.50,combate,20261216", fecha: "2026-12-16T13:00:00.000Z", lat: 15.5, lon: 32.5, cat: "combate", codigo: "190", pais: "sd", lugar: "Jartum", titulo: null, url: "https://e.org/1", n: 1, conflicto: "sudan" }];
    const base = falso({
      "lastupdate.txt": txt(LAST),
      ".export.CSV.zip": bin(zip(filaCsv("1"))),
      "api.gdeltproject.org": txt(NOTICIAS),
      "prev.test/data/live/events.json": txt(JSON.stringify(previo)),
      "prev.test/data/live/meta.json": txt(JSON.stringify({ actualizado: "2026-12-16T13:05:00Z", eventos_hasta: "2026-12-16T13:00:00.000Z" })),
    });
    const espia = (async (u: RequestInfo | URL, i?: RequestInit) => {
      pedidas.push(String(u));
      return base(u, i);
    }) as typeof fetch;
    const meta = await runUpdate(opts(espia));
    expect(pedidas.filter((u) => u.endsWith(".export.CSV.zip"))).toHaveLength(0);
    expect(leer("events.json")[0].n).toBe(1);
    expect(meta.eventos_hasta).toBe("2026-12-16T13:00:00.000Z");
    expect(meta.ok).toBe(true);
  });

  it("si meta.json no se puede leer, sigue desde el evento publicado más reciente en vez de sumar 24 h", async () => {
    const pedidas: string[] = [];
    const previo: Evento[] = [{ id: "15.50,32.50,combate,20261216", fecha: "2026-12-16T12:00:00.000Z", lat: 15.5, lon: 32.5, cat: "combate", codigo: "190", pais: "sd", lugar: "Jartum", titulo: null, url: "https://e.org/1", n: 3, conflicto: "sudan" }];
    const base = falso({
      "lastupdate.txt": txt(LAST),
      ".export.CSV.zip": bin(zip("")),
      "api.gdeltproject.org": txt(NOTICIAS),
      "prev.test/data/live/events.json": txt(JSON.stringify(previo)),
      "prev.test/data/live/meta.json": txt("error", 502),
    });
    const espia = (async (u: RequestInfo | URL, i?: RequestInit) => {
      pedidas.push(String(u));
      return base(u, i);
    }) as typeof fetch;
    const meta = await runUpdate(opts(espia));
    expect(pedidas.filter((u) => u.endsWith(".export.CSV.zip"))).toHaveLength(4);
    expect(leer("events.json")[0].n).toBe(3);
    expect(meta.ok).toBe(false);
    expect(meta.eventos_hasta).toBe("2026-12-16T13:00:00.000Z");
  });

  it("si las noticias publicadas de un conflicto fuera de turno fallan (no 404), aborta en vez de vaciarlas", async () => {
    const otro = (id: string) => ({ ...conflicto, id });
    writeFileSync(join(dataDir, "conflicts.json"), JSON.stringify(["palestina", "a", "b", "c", "d", "e"].map(otro)));
    await expect(
      runUpdate(opts(falso({
        "lastupdate.txt": txt(LAST),
        ".export.CSV.zip": bin(zip("")),
        "api.gdeltproject.org": txt(NOTICIAS),
        "prev.test/data/live/news/": txt("error", 503),
      }))),
    ).rejects.toThrow(/news\//);
  });

  it("primer despliegue: sin eventos previos (404) empieza vacío", async () => {
    const meta = await runUpdate(opts(falso({
      "lastupdate.txt": txt(LAST),
      ".export.CSV.zip": bin(zip(filaCsv("9"))),
      "api.gdeltproject.org": txt(NOTICIAS),
    })));
    expect(meta.ok).toBe(true);
    expect(leer("events.json").map((e: Evento) => e.n)).toEqual([1]);
  });

  it("sin prevBase también funciona", async () => {
    const meta = await runUpdate(opts(falso({
      "lastupdate.txt": txt(LAST),
      ".export.CSV.zip": bin(zip(filaCsv("9"))),
      "api.gdeltproject.org": txt(NOTICIAS),
    }), null));
    expect(meta.ok).toBe(true);
  });

  it("si la API de noticias limita el ritmo, reutiliza las noticias previas", async () => {
    const previas = [{ titulo: "Antigua", medio: "e.org", fecha: "2026-12-15T00:00:00.000Z", idioma: "es", url: "https://e.org/v" }];
    const meta = await runUpdate(opts(falso({
      "lastupdate.txt": txt(LAST),
      ".export.CSV.zip": bin(zip(filaCsv("9"))),
      "api.gdeltproject.org": txt(LIMITE),
      "prev.test/data/live/news/sudan.json": txt(JSON.stringify(previas)),
    })));
    expect(meta.ok).toBe(false);
    expect(meta.errores.join()).toMatch(/sudan/);
    expect(leer("news/sudan.json")).toEqual(previas);
  });

  it("si lastupdate.txt falla, conserva los eventos previos dentro de 72 h", async () => {
    const ev = (id: string, fecha: string): Evento => ({
      id, fecha, lat: 15, lon: 30, cat: "combate", codigo: "190", pais: "sd", lugar: "", titulo: null, url: "", n: 3, conflicto: "sudan",
    });
    const previos = [ev("reciente", "2026-12-16T10:00:00.000Z"), ev("viejo", "2026-12-13T10:00:00.000Z")];
    const meta = await runUpdate(opts(falso({
      "lastupdate.txt": txt("caído", 500),
      "api.gdeltproject.org": txt(NOTICIAS),
      "prev.test/data/live/events.json": txt(JSON.stringify(previos)),
    })));
    expect(meta.ok).toBe(false);
    expect(meta.errores.join()).toMatch(/eventos/);
    expect(leer("events.json").map((e: Evento) => e.id)).toEqual(["reciente"]);
    expect(meta.eventos_24h).toBe(3);
  });

  it("solo pide las noticias de los conflictos de turno y copia las demás", async () => {
    const otros = ["a", "b", "c", "d"].map((id) => ({ ...conflicto, id, terminos_gdelt: `termino-${id}` }));
    writeFileSync(join(dataDir, "conflicts.json"), JSON.stringify([{ ...conflicto, id: "palestina", terminos_gdelt: "termino-palestina" }, ...otros]));
    const previas = [{ titulo: "De c", medio: "e.org", fecha: "2026-12-15T00:00:00.000Z", idioma: "es", url: "https://e.org/c" }];
    const pedidas: string[] = [];
    const base = falso({
      "lastupdate.txt": txt(LAST),
      ".export.CSV.zip": bin(zip("")),
      "api.gdeltproject.org": txt(NOTICIAS),
      "prev.test/data/live/news/c.json": txt(JSON.stringify(previas)),
    });
    const espia = (async (u: RequestInfo | URL, i?: RequestInit) => {
      pedidas.push(decodeURIComponent(String(u)));
      return base(u, i);
    }) as typeof fetch;
    // 13:10 UTC → turno 13: d, a, b
    const meta = await runUpdate(opts(espia));
    const consultas = pedidas.filter((u) => u.includes("api.gdeltproject.org")).map((u) => u.match(/termino-\w+/)![0]);
    expect(consultas.sort()).toEqual(["termino-a", "termino-b", "termino-d", "termino-palestina"]);
    expect(leer("news/c.json")).toEqual(previas);
    expect(leer("news/a.json")[0].titulo).toBe("Titular");
    expect(meta.ok).toBe(true);
  });

  it("fuera de turno y sin noticias previas publica una lista vacía", async () => {
    const otros = ["a", "b", "c", "d"].map((id) => ({ ...conflicto, id, terminos_gdelt: `termino-${id}` }));
    writeFileSync(join(dataDir, "conflicts.json"), JSON.stringify([{ ...conflicto, id: "palestina" }, ...otros]));
    await runUpdate(opts(falso({ "lastupdate.txt": txt(LAST), ".export.CSV.zip": bin(zip("")), "api.gdeltproject.org": txt(NOTICIAS) })));
    expect(leer("news/c.json")).toEqual([]);
  });

  it("descarta los eventos de medios bloqueados", async () => {
    const malo = filaCsv("1").replace("https://e.org/1", "https://www.malo.org/1");
    await runUpdate(opts(falso({ "lastupdate.txt": txt(LAST), ".export.CSV.zip": bin(zip(malo)), "api.gdeltproject.org": txt(NOTICIAS) })));
    expect(leer("events.json")).toEqual([]);
  });

  it("un conflicts.json inválido aborta", async () => {
    mkdirSync(dataDir, { recursive: true });
    writeFileSync(join(dataDir, "conflicts.json"), "{}");
    await expect(runUpdate(opts(falso({})))).rejects.toThrow(/conflicts.json/);
  });

  it("si el fichero más reciente aún no está subido (404), usa los anteriores y lo deja para la próxima vez", async () => {
    const meta = await runUpdate(opts(falso({
      "lastupdate.txt": txt(LAST),
      "130000.export": txt("no", 404),
      "124500.export": bin(zip(filaCsv("2"))),
      "123000.export": bin(zip("")),
      "121500.export": bin(zip("")),
      "api.gdeltproject.org": txt(NOTICIAS),
      "prev.test/data/live/events.json": txt("[]"),
      "prev.test/data/live/meta.json": txt(JSON.stringify({ actualizado: "2026-12-16T12:10:00Z", eventos_hasta: "2026-12-16T12:00:00.000Z" })),
    })));
    expect(leer("events.json")).toHaveLength(1);
    expect(meta.eventos_hasta).toBe("2026-12-16T12:45:00.000Z");
    expect(meta.ok).toBe(true);
  });

  it("si no se puede bajar ningún fichero de eventos, es un error y conserva el cursor", async () => {
    const meta = await runUpdate(opts(falso({
      "lastupdate.txt": txt(LAST),
      ".export.CSV.zip": txt("no", 404),
      "api.gdeltproject.org": txt(NOTICIAS),
      "prev.test/data/live/events.json": txt("[]"),
      "prev.test/data/live/meta.json": txt(JSON.stringify({ actualizado: "2026-12-16T12:10:00Z", eventos_hasta: "2026-12-16T12:00:00.000Z" })),
    })));
    expect(meta.ok).toBe(false);
    expect(meta.eventos_hasta).toBe("2026-12-16T12:00:00.000Z");
  });

  it("registra hasta qué fichero de GDELT llegan los eventos", async () => {
    const meta = await runUpdate(opts(falso({
      "lastupdate.txt": txt(LAST),
      ".export.CSV.zip": bin(zip(filaCsv("9"))),
      "api.gdeltproject.org": txt(NOTICIAS),
    })));
    expect(meta.eventos_hasta).toBe("2026-12-16T13:00:00.000Z");
  });

  it("si fallan los eventos, conserva el cursor previo para recuperar el hueco después", async () => {
    const meta = await runUpdate(opts(falso({
      "lastupdate.txt": txt("caído", 500),
      "api.gdeltproject.org": txt(NOTICIAS),
      "prev.test/data/live/meta.json": txt(JSON.stringify({ actualizado: "2026-12-16T12:07:00Z", eventos_hasta: "2026-12-16T11:00:00.000Z" })),
      "prev.test/data/live/events.json": txt("[]"),
    })));
    expect(meta.eventos_hasta).toBe("2026-12-16T11:00:00.000Z");
  });

  it("calcula el hueco desde eventos_hasta, no desde la última ejecución", async () => {
    const pedidas: string[] = [];
    const base = falso({
      "lastupdate.txt": txt(LAST),
      ".export.CSV.zip": bin(zip("")),
      "api.gdeltproject.org": txt(NOTICIAS),
      "prev.test/data/live/meta.json": txt(JSON.stringify({ actualizado: "2026-12-16T13:00:00Z", eventos_hasta: "2026-12-16T10:00:00.000Z" })),
      "prev.test/data/live/events.json": txt("[]"),
    });
    const espia = (async (u: RequestInfo | URL, i?: RequestInit) => {
      pedidas.push(String(u));
      return base(u, i);
    }) as typeof fetch;
    await runUpdate(opts(espia));
    // 10:00 → 13:10 son 13 ficheros de 15 min más el actual
    expect(pedidas.filter((u) => u.endsWith(".export.CSV.zip"))).toHaveLength(12);
  });

  it("si los eventos publicados no se pueden leer (error distinto de 404), aborta sin pisar la ventana", async () => {
    await expect(runUpdate(opts(falso({
      "lastupdate.txt": txt(LAST),
      ".export.CSV.zip": bin(zip(filaCsv("9"))),
      "api.gdeltproject.org": txt(NOTICIAS),
      "prev.test/data/live/events.json": txt("error", 503),
    })))).rejects.toThrow(/events.json/);
  });

  it("reintenta las noticias cuando GDELT limita el ritmo", async () => {
    let llamadas = 0;
    const meta = await runUpdate(opts(falso({
      "lastupdate.txt": txt(LAST),
      ".export.CSV.zip": bin(zip(filaCsv("9"))),
      "api.gdeltproject.org": () => (++llamadas === 1 ? new Response(LIMITE, { status: 429 }) : new Response(NOTICIAS)),
    })));
    expect(meta.ok).toBe(true);
    expect(leer("news/sudan.json")[0].titulo).toBe("Titular");
  });

  it("si un conflicto agota los reintentos, los demás solo lo intentan una vez", async () => {
    writeFileSync(join(dataDir, "conflicts.json"), JSON.stringify([conflicto, { ...conflicto, id: "otro" }, { ...conflicto, id: "tercero" }]));
    let llamadas = 0;
    const meta = await runUpdate(opts(falso({
      "lastupdate.txt": txt(LAST),
      ".export.CSV.zip": bin(zip("")),
      "api.gdeltproject.org": () => (llamadas++, new Response(LIMITE, { status: 429 })),
    })));
    expect(llamadas).toBe(3 + 1 + 1);
    expect(meta.errores).toHaveLength(3);
  });
});
