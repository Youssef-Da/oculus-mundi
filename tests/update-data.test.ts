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
  terminos: "Sudan RSF", zonas_actualizadas: "2026-12-10", fuentes_zonas: [{ titulo: "f", url: "https://e.org" }],
};

function filaCsv(id: string): string {
  const c = new Array(61).fill("");
  Object.assign(c, { 0: id, 6: "A", 25: "1", 51: "4", 26: "190", 28: "19", 52: "Jartum", 53: "SU", 56: "15.5", 57: "32.5", 59: "20261216130000", 60: `https://e.org/${id}/rsf-fighters-clash-with-army-in-khartoum` });
  return c.join("\t");
}
const zip = (txt: string) => zipSync({ "x.export.CSV": strToU8(txt) });
const LAST = "1 a http://data.gdeltproject.org/gdeltv2/20261216130000.export.CSV.zip\n";
const TITULAR = "Las RSF atacan en Sudán";
const canal = (...items: [string, string][]) =>
  `<rss><channel>${items.map(([t, u]) => `<item><title>${t}</title><link>${u}</link><pubDate>Wed, 16 Dec 2026 05:00:00 GMT</pubDate></item>`).join("")}</channel></rss>`;
const CANAL = canal([TITULAR, "https://e.org/n"]);

type Rutas = Record<string, () => Response>;
const falso = (rutas: Rutas): typeof fetch =>
  (async (input: RequestInfo | URL) => {
    const url = String(input);
    const clave = Object.keys(rutas).find((k) => url.includes(k));
    return clave ? rutas[clave]() : new Response("no", { status: 404 });
  }) as typeof fetch;

const bin = (b: Uint8Array) => () => new Response(b as BodyInit);
const txt = (t: string, status = 200) => () => new Response(t, { status });

const CANALES = [{ url: "https://canal.test/rss", idioma: "es" }];
let dataDir: string, outDir: string;
beforeEach(() => {
  dataDir = mkdtempSync(join(tmpdir(), "om-"));
  outDir = join(dataDir, "live");
  writeFileSync(join(dataDir, "conflicts.json"), JSON.stringify([conflicto]));
  writeFileSync(join(dataDir, "medios.json"), JSON.stringify({ canales: CANALES, confianza: ["e.org"], por_conflicto: {}, bloqueados: ["malo.org"] }));
});
const leer = (f: string) => JSON.parse(readFileSync(join(outDir, f), "utf8"));
const opts = (f: typeof fetch, prevBase: string | null = "https://prev.test") => ({ fetch: f, now, prevBase, outDir, dataDir, esperar: async () => {} });

describe("runUpdate", () => {
  it("camino feliz: escribe eventos, noticias y meta", async () => {
    const meta = await runUpdate(opts(falso({
      "lastupdate.txt": txt(LAST),
      "130000.export": bin(zip(filaCsv("1"))),
      "124500.export": bin(zip(filaCsv("2"))),
      "123000.export": bin(zip(filaCsv("1"))),
      "121500.export": bin(zip("")),
      "canal.test": txt(CANAL),
      "prev.test/data/live/events.json": txt("[]"),
    })));
    expect(meta.ok).toBe(true);
    expect(meta.actualizado).toBe(now.toISOString());
    const evs: Evento[] = leer("events.json");
    expect(evs).toHaveLength(1);
    expect(evs[0]).toMatchObject({ id: "15.50,32.50,combate,20261216", n: 2, pais: "sd", conflicto: "sudan" });
    expect(meta.eventos_72h).toBe(2);
    expect(meta.eventos_24h).toBe(2);
    expect(leer("news/sudan.json")[0]).toMatchObject({ titulo: TITULAR, medio: "e.org", idioma: "es" });
    expect(leer("meta.json")).toEqual(meta);
  });

  it("pide los ficheros perdidos desde la última actualización publicada", async () => {
    const pedidas: string[] = [];
    const base = falso({
      "lastupdate.txt": txt(LAST),
      ".export.CSV.zip": bin(zip("")),
      "canal.test": txt(CANAL),
      "prev.test/data/live/events.json": txt("[]"),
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
      "canal.test": txt(CANAL),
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
      "canal.test": txt(CANAL),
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
      "canal.test": txt(CANAL),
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

  it("si las noticias publicadas no se pueden leer (no 404), aborta en vez de perderlas", async () => {
    const otro = (id: string) => ({ ...conflicto, id });
    writeFileSync(join(dataDir, "conflicts.json"), JSON.stringify(["palestina", "a", "b", "c", "d", "e"].map(otro)));
    await expect(
      runUpdate(opts(falso({
        "lastupdate.txt": txt(LAST),
        ".export.CSV.zip": bin(zip("")),
        "canal.test": txt(CANAL),
        "prev.test/data/live/news/": txt("error", 503),
      }))),
    ).rejects.toThrow(/news\//);
  });

  it("primer despliegue: sin eventos previos (404) empieza vacío", async () => {
    const meta = await runUpdate(opts(falso({
      "lastupdate.txt": txt(LAST),
      ".export.CSV.zip": bin(zip(filaCsv("9"))),
      "canal.test": txt(CANAL),
    })));
    expect(meta.ok).toBe(true);
    expect(leer("events.json").map((e: Evento) => e.n)).toEqual([1]);
  });

  it("sin prevBase también funciona", async () => {
    const meta = await runUpdate(opts(falso({
      "lastupdate.txt": txt(LAST),
      ".export.CSV.zip": bin(zip(filaCsv("9"))),
      "canal.test": txt(CANAL),
    }), null));
    expect(meta.ok).toBe(true);
  });

  it("si lastupdate.txt falla, conserva los eventos previos dentro de 72 h", async () => {
    const ev = (id: string, fecha: string): Evento => ({
      id, fecha, lat: 15, lon: 30, cat: "combate", codigo: "190", pais: "sd", lugar: "", titulo: null, url: "", n: 3, conflicto: "sudan",
    });
    const previos = [ev("reciente", "2026-12-16T10:00:00.000Z"), ev("viejo", "2026-12-13T10:00:00.000Z")];
    const meta = await runUpdate(opts(falso({
      "lastupdate.txt": txt("caído", 500),
      "canal.test": txt(CANAL),
      "prev.test/data/live/events.json": txt(JSON.stringify(previos)),
    })));
    expect(meta.ok).toBe(false);
    expect(meta.errores.join()).toMatch(/eventos/);
    expect(leer("events.json").map((e: Evento) => e.id)).toEqual(["reciente"]);
    expect(meta.eventos_24h).toBe(3);
  });

  it("descarta los eventos de medios bloqueados", async () => {
    const malo = filaCsv("1").replace("https://e.org/1", "https://www.malo.org/1");
    await runUpdate(opts(falso({ "lastupdate.txt": txt(LAST), ".export.CSV.zip": bin(zip(malo)), "canal.test": txt(CANAL) })));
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
      "canal.test": txt(CANAL),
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
      "canal.test": txt(CANAL),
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
      "canal.test": txt(CANAL),
    })));
    expect(meta.eventos_hasta).toBe("2026-12-16T13:00:00.000Z");
  });

  it("si fallan los eventos, conserva el cursor previo para recuperar el hueco después", async () => {
    const meta = await runUpdate(opts(falso({
      "lastupdate.txt": txt("caído", 500),
      "canal.test": txt(CANAL),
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
      "canal.test": txt(CANAL),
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
      "canal.test": txt(CANAL),
      "prev.test/data/live/events.json": txt("error", 503),
    })))).rejects.toThrow(/events.json/);
  });

  it("reparte las noticias por conflicto según sus términos y suma las ya publicadas", async () => {
    writeFileSync(join(dataDir, "conflicts.json"), JSON.stringify([conflicto, { ...conflicto, id: "yemen", terminos: "Yemen Houthis" }]));
    const previas = [{ titulo: "Antigua", medio: "e.org", fecha: "2026-12-15T00:00:00.000Z", idioma: "en", url: "https://e.org/v" }];
    await runUpdate(opts(falso({
      "lastupdate.txt": txt(LAST),
      ".export.CSV.zip": bin(zip("")),
      "canal.test": txt(canal([TITULAR, "https://e.org/n"], ["Ataque de los Houthis en Yemen", "https://e.org/y"], ["RSF en Sudán, de otro medio", "https://otro.org/x"])),
      "prev.test/data/live/news/sudan.json": txt(JSON.stringify(previas)),
    })));
    expect(leer("news/sudan.json").map((n: { url: string }) => n.url)).toEqual(["https://e.org/n", "https://e.org/v"]);
    expect(leer("news/yemen.json").map((n: { url: string }) => n.url)).toEqual(["https://e.org/y"]);
  });

  it("reintenta una vez un canal que falla", async () => {
    let llamadas = 0;
    await runUpdate(opts(falso({
      "lastupdate.txt": txt(LAST),
      ".export.CSV.zip": bin(zip("")),
      "canal.test": () => (++llamadas === 1 ? new Response("no", { status: 404 }) : new Response(CANAL)),
    })));
    expect(llamadas).toBe(2);
    expect(leer("news/sudan.json")[0].titulo).toBe(TITULAR);
  });

  it("un canal caído no es un error; si cae la mitad o más, sí, y se conservan las noticias publicadas", async () => {
    const previas = [{ titulo: "Antigua", medio: "e.org", fecha: "2026-12-15T00:00:00.000Z", idioma: "es", url: "https://e.org/v" }];
    const medios = (canales: object[]) =>
      writeFileSync(join(dataDir, "medios.json"), JSON.stringify({ canales, confianza: ["e.org"], por_conflicto: {}, bloqueados: [] }));
    const rutas = {
      "lastupdate.txt": txt(LAST),
      ".export.CSV.zip": bin(zip("")),
      "canal.test": txt(CANAL),
      "caido.test": txt("error", 500),
      "prev.test/data/live/news/sudan.json": txt(JSON.stringify(previas)),
    };
    medios([...CANALES, { url: "https://caido.test/1", idioma: "en" }, { url: "https://canal.test/2", idioma: "es" }]);
    expect((await runUpdate(opts(falso(rutas)))).ok).toBe(true);
    medios([...CANALES, { url: "https://caido.test/1", idioma: "en" }]);
    const meta = await runUpdate(opts(falso(rutas)));
    expect(meta.ok).toBe(false);
    expect(meta.errores.join()).toMatch(/1 de 2 canales/);
    medios([{ url: "https://caido.test/1", idioma: "en" }]);
    await runUpdate(opts(falso(rutas)));
    expect(leer("news/sudan.json")).toEqual(previas);
  });

  const NOTICIA = { titulo: "Antigua", medio: "e.org", fecha: "2026-12-15T00:00:00.000Z", idioma: "es", url: "https://e.org/v" };
  const SIN_EVENTOS = { "lastupdate.txt": txt(LAST), ".export.CSV.zip": bin(zip("")), "canal.test": txt(CANAL) };

  it("un 503 pasajero de Pages se reintenta y no se pierde ninguna noticia", async () => {
    let llamadas = 0;
    const meta = await runUpdate(opts(falso({
      ...SIN_EVENTOS,
      "prev.test/data/live/news/sudan.json": () => (++llamadas < 3 ? new Response("no", { status: 503 }) : new Response(JSON.stringify([NOTICIA]))),
    })));
    expect(llamadas).toBe(3);
    expect(meta.ok).toBe(true);
    expect(leer("news/sudan.json").map((n: { url: string }) => n.url)).toEqual(["https://e.org/n", "https://e.org/v"]);
  });

  it("también aborta si no se pueden leer las noticias de un país", async () => {
    writeFileSync(join(dataDir, "paises-terminos.json"), JSON.stringify({ sd: "Sudan" }));
    await expect(runUpdate(opts(falso({ ...SIN_EVENTOS, "news/paises/sd.json": txt("error", 503) })))).rejects.toThrow(/news\/paises\/sd.json/);
  });

  it("recupera todas las noticias de noticias.json con una sola petición y la vuelve a escribir", async () => {
    writeFileSync(join(dataDir, "paises-terminos.json"), JSON.stringify({ sd: "Sudan", ye: "Yemen" }));
    const pedidas: string[] = [];
    const base = falso({
      ...SIN_EVENTOS,
      "prev.test/data/live/noticias.json": txt(JSON.stringify({ conflictos: { sudan: [NOTICIA] }, paises: { ye: [NOTICIA] } })),
    });
    await runUpdate(opts((async (u: RequestInfo | URL, i?: RequestInit) => {
      pedidas.push(String(u));
      return base(u, i);
    }) as typeof fetch));
    expect(pedidas.filter((u) => u.includes("/news/"))).toEqual([]);
    expect(leer("news/sudan.json")).toHaveLength(2);
    expect(leer("news/paises/ye.json")).toEqual([NOTICIA]);
    expect(leer("noticias.json")).toEqual({
      conflictos: { sudan: leer("news/sudan.json") },
      paises: { sd: leer("news/paises/sd.json"), ye: [NOTICIA] },
    });
  });

  it("si noticias.json no responde, usa los ficheros sueltos", async () => {
    await runUpdate(opts(falso({
      ...SIN_EVENTOS,
      "prev.test/data/live/noticias.json": txt("error", 503),
      "prev.test/data/live/news/sudan.json": txt(JSON.stringify([NOTICIA])),
    })));
    expect(leer("news/sudan.json")).toHaveLength(2);
  });

  it("un 404 de los eventos con meta.json publicado es un fallo de Pages, no un primer despliegue", async () => {
    await expect(runUpdate(opts(falso({
      ...SIN_EVENTOS,
      "prev.test/data/live/meta.json": txt(JSON.stringify({ actualizado: "2026-12-16T12:10:00Z" })),
    })))).rejects.toThrow(/events.json/);
  });

  it("sin meta.json, el cursor no se fía de la hora de las noticias de prensa", async () => {
    const base: Evento = { id: "g", fecha: "2026-12-16T12:00:00.000Z", lat: 15.5, lon: 32.5, cat: "combate", codigo: "190", pais: "sd", lugar: "Jartum", titulo: null, url: "https://e.org/1", n: 1, conflicto: "sudan" };
    const pedidas: string[] = [];
    const f = falso({ ...SIN_EVENTOS, "prev.test/data/live/events.json": txt(JSON.stringify([base, { ...base, id: "p", codigo: "prensa", fecha: "2026-12-16T13:05:00.000Z" }])) });
    await runUpdate(opts((async (u: RequestInfo | URL, i?: RequestInit) => {
      pedidas.push(String(u));
      return f(u, i);
    }) as typeof fetch));
    expect(pedidas.filter((u) => u.endsWith(".export.CSV.zip"))).toHaveLength(4);
  });
});
