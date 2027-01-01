import { describe, expect, it } from "vitest";
import { agrupar, categoriaDe, depurar, exportUrls, fechaEnUrl, ficherosPendientes, mergeWindow, parseEventsCsv } from "../scripts/lib/events";
import type { Conflicto, Evento } from "../src/types";

function fila(
  o: { id?: string; codigo?: string; lat?: string; lon?: string; added?: string; url?: string; fips?: string; raiz?: string; tipo?: string; sql?: string } = {},
): string {
  const c = new Array(61).fill("");
  const codigo = o.codigo ?? "193";
  c[0] = o.id ?? "1";
  c[1] = o.sql ?? "20261216";
  c[6] = "SUDAN";
  c[16] = "REBEL";
  c[25] = o.raiz ?? "1";
  c[26] = codigo;
  c[28] = codigo.slice(0, 2);
  c[51] = o.tipo ?? "4";
  c[52] = "Khartoum, Sudan";
  c[53] = o.fips ?? "SU";
  c[56] = o.lat ?? "15.5";
  c[57] = o.lon ?? "32.5";
  c[59] = o.added ?? "20261216130000";
  c[60] = o.url ?? "https://example.org/news/rsf-shells-market-in-khartoum-2291.html";
  return c.join("\t");
}

describe("exportUrls", () => {
  it("devuelve el último fichero y los tres anteriores en https", () => {
    const txt =
      "111 abc http://data.gdeltproject.org/gdeltv2/20261216130000.export.CSV.zip\n" +
      "222 def http://data.gdeltproject.org/gdeltv2/20261216130000.mentions.CSV.zip\n";
    expect(exportUrls(txt)).toEqual([
      "https://data.gdeltproject.org/gdeltv2/20261216130000.export.CSV.zip",
      "https://data.gdeltproject.org/gdeltv2/20261216124500.export.CSV.zip",
      "https://data.gdeltproject.org/gdeltv2/20261216123000.export.CSV.zip",
      "https://data.gdeltproject.org/gdeltv2/20261216121500.export.CSV.zip",
    ]);
  });
  it("cruza la medianoche", () => {
    const txt = "1 a http://data.gdeltproject.org/gdeltv2/20261217000000.export.CSV.zip";
    expect(exportUrls(txt, 2)[1]).toContain("20261216234500");
  });
  it("lanza un error si no encuentra el fichero de eventos", () => {
    expect(() => exportUrls("nada")).toThrow();
  });
});

describe("ficherosPendientes", () => {
  const ahora = new Date("2026-12-16T13:10:00Z");
  it("sin actualización previa recupera 24 h (96 ficheros)", () => {
    expect(ficherosPendientes(null, ahora)).toBe(96);
  });
  it("con una actualización de hace una hora pide 5", () => {
    expect(ficherosPendientes("2026-12-16T12:10:00Z", ahora)).toBe(5);
  });
  it("nunca menos de 4 ni más de 96", () => {
    expect(ficherosPendientes("2026-12-16T13:05:00Z", ahora)).toBe(4);
    expect(ficherosPendientes("2026-12-10T00:00:00Z", ahora)).toBe(96);
  });
});

describe("categoriaDe", () => {
  it.each([
    ["1951", "aereo"],
    ["195", "aereo"],
    ["193", "combate"],
    ["190", "combate"],
    ["1832", "explosion"],
    ["186", "ataque"],
    ["181", "ataque"],
    ["202", "masacre"],
    ["173", "detencion"],
    ["1751", "detencion"],
    ["145", "disturbios"],
    ["1451", "disturbios"],
    ["141", "protesta"],
    ["172", null],
    ["010", null],
    ["150", null],
  ])("%s → %s", (codigo, cat) => {
    expect(categoriaDe(codigo)).toBe(cat);
  });
});

describe("fechaEnUrl", () => {
  it("lee fechas de la ruta y no confunde identificadores", () => {
    expect(fechaEnUrl("https://a.com/2015/02/oruga.html")?.toISOString().slice(0, 10)).toBe("2015-02-28");
    expect(fechaEnUrl("https://a.com/economy/20261217/bok-uproar")?.toISOString().slice(0, 10)).toBe("2026-12-17");
    expect(fechaEnUrl("https://a.com/news/2026-12-16/x")?.toISOString().slice(0, 10)).toBe("2026-12-16");
    expect(fechaEnUrl("https://a.com/article/10973280")).toBeNull();
    expect(fechaEnUrl("https://a.com/news/2011234567-story")).toBeNull();
  });
});

describe("parseEventsCsv", () => {
  it("descarta artículos viejos por la fecha del evento o de la URL", () => {
    const texto = [
      fila({ id: "1" }),
      fila({ id: "2", sql: "20251216" }),
      fila({ id: "3", url: "https://e.org/2014/05/rsf-shells-market-in-khartoum" }),
      fila({ id: "4", url: "https://e.org/2026/12/15/rsf-shells-market-in-khartoum" }),
    ].join("\n");
    expect(parseEventsCsv(texto).map((e) => e.id)).toEqual(["1", "4"]);
  });
  it("añade la diplomacia con su código CAMEO", () => {
    expect(categoriaDe("046")).toBe("diplomacia");
    expect(categoriaDe("0871")).toBe("diplomacia");
    expect(categoriaDe("163")).toBe("diplomacia");
    const [e] = parseEventsCsv(fila({ codigo: "057", url: "https://e.org/sudan-and-chad-sign-peace-agreement" }));
    expect(e.cat).toBe("diplomacia");
  });
  it("conserva las categorías del radar y descarta el resto", () => {
    const texto = [
      fila({ id: "1" }),
      fila({ id: "2", codigo: "010" }),
      fila({ id: "3", lat: "" }),
      fila({ id: "4" }).split("\t").slice(0, 40).join("\t"),
      fila({ id: "5", codigo: "173" }),
      fila({ id: "6", codigo: "172" }),
      "",
    ].join("\n");
    const evs = parseEventsCsv(texto);
    expect(evs.map((e) => e.id)).toEqual(["1", "5"]);
    expect(evs[0]).toEqual({
      id: "1",
      fecha: "2026-12-16T13:00:00.000Z",
      lat: 15.5,
      lon: 32.5,
      cat: "combate",
      codigo: "193",
      pais: "sd",
      lugar: "Khartoum, Sudan",
      titulo: "Rsf shells market in khartoum",
      url: "https://example.org/news/rsf-shells-market-in-khartoum-2291.html",
    });
  });
  it("descarta las fuentes bloqueadas, también con subdominio", () => {
    const texto = [
      fila({ id: "1", url: "https://www.timesofisrael.com/liveblog/rsf-fighters-clash-with-army" }),
      fila({ id: "2", url: "https://timesofisrael.com/rsf-fighters-clash-with-army" }),
      fila({ id: "3", url: "https://notimesofisrael.com/rsf-fighters-clash-with-army" }),
    ].join("\n");
    expect(parseEventsCsv(texto, ["timesofisrael.com"]).map((e) => e.id)).toEqual(["3"]);
  });
  it("solo se queda con el evento principal de cada artículo", () => {
    const texto = [fila({ id: "1", raiz: "1" }), fila({ id: "2", raiz: "0" })].join("\n");
    expect(parseEventsCsv(texto).map((e) => e.id)).toEqual(["1"]);
  });
  it("descarta los eventos que GDELT solo ubica a nivel de país (caen en su centro)", () => {
    const texto = [fila({ id: "1", tipo: "1" }), fila({ id: "2", tipo: "4" }), fila({ id: "3", tipo: "3" })].join("\n");
    expect(parseEventsCsv(texto).map((e) => e.id)).toEqual(["2", "3"]);
  });
  it("descarta las noticias de deportes", () => {
    const texto = [
      fila({ id: "1", url: "https://e.com/sport/football/baldes-camp-contacts-liverpool-as-man-united-eye-move" }),
      fila({ id: "2", url: "https://e.com/deportes/futbol/el-barca-ataca" }),
      fila({ id: "3", url: "https://e.com/news/liverpool-transfer-battle-heats-up" }),
      fila({ id: "4", url: "https://e.com/world/israeli-strike-hits-gaza-sports-hall" }),
    ].join("\n");
    expect(parseEventsCsv(texto).map((e) => e.id)).toEqual(["4"]);
  });
  it("pone la bandera de Palestina en Gaza, Cisjordania e Israel", () => {
    const texto = ["GZ", "WE", "IS", "XX"].map((f, i) => fila({ id: String(i), fips: f })).join("\n");
    expect(parseEventsCsv(texto).map((e) => e.pais)).toEqual(["ps", "ps", "ps", null]);
  });
});

const crudo = (o: Partial<ReturnType<typeof parseEventsCsv>[number]> = {}) => ({
  id: "1",
  fecha: "2026-12-16T13:00:00.000Z",
  lat: 15.5012,
  lon: 32.4988,
  cat: "combate" as const,
  codigo: "193",
  pais: "sd",
  lugar: "Khartoum, Sudan",
  titulo: "Rebel fighters clash with the army",
  url: "https://example.org/a",
  ...o,
});

const sudan = {
  id: "sudan",
  encuadre: [21.8, 8.6, 38.6, 22.2],
} as unknown as Conflicto;

describe("agrupar", () => {
  it("une los eventos del mismo lugar, categoría y día", () => {
    const evs = agrupar(
      [
        crudo({ id: "1", url: "https://a.org/1" }),
        crudo({ id: "2", fecha: "2026-12-16T15:00:00.000Z", url: "https://a.org/2", titulo: "Nuevo" }),
        crudo({ id: "3", url: "https://a.org/2" }),
        crudo({ id: "4", cat: "protesta", url: "https://a.org/3" }),
        crudo({ id: "5", fecha: "2026-12-17T01:00:00.000Z", url: "https://a.org/4" }),
      ],
      [sudan],
    );
    expect(evs).toHaveLength(3);
    const g = evs.find((e) => e.id === "15.50,32.50,combate,20261216")!;
    expect(g).toMatchObject({ n: 2, fecha: "2026-12-16T15:00:00.000Z", url: "https://a.org/2", titulo: "Nuevo", conflicto: "sudan" });
  });
  it("los eventos fuera de todo conflicto se conservan sin conflicto", () => {
    const [e] = agrupar([crudo({ lat: 59.33, lon: 18.06 })], [sudan]);
    expect(e.conflicto).toBeNull();
  });
  it("fuera de las zonas vigiladas, ataques y detenciones necesitan contexto político o armado", () => {
    const fuera = { lat: 29.4, lon: -98.5 };
    const evs = agrupar(
      [
        crudo({ ...fuera, id: "1", cat: "detencion", titulo: "Man arrested for kicking woman", url: "https://a.org/1" }),
        crudo({ ...fuera, id: "2", cat: "detencion", titulo: "Journalist arrested at protest", url: "https://a.org/2" }),
        crudo({ ...fuera, id: "3", cat: "combate", titulo: "Troops clash", url: "https://a.org/3" }),
        crudo({ id: "4", cat: "detencion", titulo: "Man arrested in Khartoum", url: "https://a.org/4" }),
        crudo({ ...fuera, id: "5", cat: "combate", titulo: null, url: "https://a.org/5" }),
        crudo({ id: "6", cat: "combate", titulo: null, url: "https://a.org/6" }),
      ],
      [sudan],
    );
    expect(evs.map((e) => e.url).sort()).toEqual(["https://a.org/2", "https://a.org/3", "https://a.org/4", "https://a.org/6"]);
  });
});

describe("mergeWindow", () => {
  const ahora = new Date("2026-12-16T14:00:00Z");
  const g = (id: string, fecha: string, n = 1): Evento => ({ ...agrupar([crudo({ fecha })], [])[0], id, n });
  it("suma los grupos repetidos y descarta lo que pasa de 72 h", () => {
    const fuera = g("viejo", "2026-12-13T13:00:00.000Z");
    const r = mergeWindow([g("a", "2026-12-16T10:00:00.000Z", 2), fuera], [g("a", "2026-12-16T12:00:00.000Z", 3), g("b", "2026-12-14T15:00:00.000Z")], ahora);
    expect(r.map((e) => [e.id, e.n, e.fecha])).toEqual([
      ["a", 5, "2026-12-16T12:00:00.000Z"],
      ["b", 1, "2026-12-14T15:00:00.000Z"],
    ]);
  });
  it("descarta los eventos del formato antiguo, sin categoría", () => {
    const viejo = { id: "x", fecha: "2026-12-16T12:00:00.000Z", lat: 1, lon: 1, codigo: "190" } as unknown as Evento;
    expect(mergeWindow([viejo], [], ahora)).toEqual([]);
  });
});

describe("conflicto de un evento", () => {
  const etiopia = { id: "etiopia", tipo: "guerra", paises: ["Etiopía"], encuadre: [33, 3.8, 43, 14.9] } as Conflicto;
  const sudan = { id: "sudan", tipo: "guerra", paises: ["Sudán"], encuadre: [21.5, 8.5, 38.8, 22.5] } as Conflicto;
  const crudo = { id: "1", fecha: "2027-01-01T10:00:00.000Z", lat: 14.03, lon: 35.38, cat: "aereo" as const, codigo: "195", pais: "sd", lugar: "Gedaref, Sudan", titulo: "Drone attack on gedaref hotel", url: "https://a.org/x" };
  it("manda el país del suceso: Gedaref es Sudán aunque caiga en el encuadre de Etiopía", () => {
    expect(agrupar([crudo], [etiopia, sudan])[0].conflicto).toBe("sudan");
  });
  it("un país ajeno al conflicto no se le atribuye", () => {
    expect(agrupar([{ ...crudo, pais: "eg" }], [etiopia, sudan])[0]?.conflicto ?? null).toBeNull();
  });
  it("al depurar se corrige el conflicto de lo ya publicado", () => {
    expect(depurar([{ ...crudo, n: 1, conflicto: "etiopia" } as Evento], [etiopia, sudan])[0].conflicto).toBe("sudan");
  });
});
