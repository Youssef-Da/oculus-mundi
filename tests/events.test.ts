import { describe, expect, it } from "vitest";
import { assignConflicts, exportUrls, ficherosPendientes, mergeWindow, parseEventsCsv } from "../scripts/lib/events";
import type { Conflicto, Evento } from "../src/types";

function fila(o: { id?: string; root?: string; lat?: string; lon?: string; added?: string } = {}): string {
  const c = new Array(61).fill("");
  c[0] = o.id ?? "1";
  c[6] = "SUDAN";
  c[16] = "REBEL";
  c[26] = (o.root ?? "19") + "0";
  c[28] = o.root ?? "19";
  c[52] = "Khartoum, Sudan";
  c[56] = o.lat ?? "15.5";
  c[57] = o.lon ?? "32.5";
  c[59] = o.added ?? "20261216130000";
  c[60] = "https://example.org/a";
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

describe("parseEventsCsv", () => {
  it("conserva la violencia (raíces 18-20) y descarta el resto", () => {
    const texto = [
      fila({ id: "1", root: "19" }),
      fila({ id: "2", root: "03" }),
      fila({ id: "3", lat: "" }),
      fila({ id: "4" }).split("\t").slice(0, 40).join("\t"),
      fila({ id: "5", root: "20" }),
      "",
    ].join("\n");
    const evs = parseEventsCsv(texto);
    expect(evs.map((e) => e.id)).toEqual(["1", "5"]);
    expect(evs[0]).toEqual({
      id: "1",
      fecha: "2026-12-16T13:00:00.000Z",
      lat: 15.5,
      lon: 32.5,
      codigo: "190",
      lugar: "Khartoum, Sudan",
      actores: "SUDAN — REBEL",
      url: "https://example.org/a",
    });
  });
  it("omite los actores vacíos", () => {
    const c = fila().split("\t");
    c[16] = "";
    expect(parseEventsCsv(c.join("\t"))[0].actores).toBe("SUDAN");
  });
});

describe("assignConflicts", () => {
  const base = { paises: ["x"], intensidad: "alta", resumen: "r", facciones: [], terminos_gdelt: "t", zonas_actualizadas: "2026-01-01", fuentes_zonas: [], centro: [0, 0] } as const;
  const grande = { ...base, id: "grande", nombre: "G", encuadre: [0, 0, 50, 50] } as unknown as Conflicto;
  const pequeño = { ...base, id: "pequeño", nombre: "P", encuadre: [30, 10, 35, 20] } as unknown as Conflicto;
  const ev = (lat: number, lon: number) => ({ id: `${lat},${lon}`, fecha: "", lat, lon, codigo: "", lugar: "", actores: "", url: "" });

  it("asigna al encuadre de menor área cuando se solapan", () => {
    expect(assignConflicts([ev(15, 32)], [grande, pequeño])[0].conflicto).toBe("pequeño");
  });
  it("descarta los eventos fuera de todo encuadre", () => {
    expect(assignConflicts([ev(-10, -10)], [grande, pequeño])).toEqual([]);
  });
});

describe("mergeWindow", () => {
  const now = new Date("2026-12-16T13:00:00Z");
  const e = (id: string, horas: number): Evento => ({
    id, fecha: new Date(now.getTime() - horas * 3600_000).toISOString(),
    lat: 0, lon: 0, codigo: "", lugar: "", actores: "", url: "", conflicto: "c",
  });
  it("deduplica, quita lo de más de 48 h y ordena del más reciente al más antiguo", () => {
    const r = mergeWindow([e("a", 10), e("b", 50)], [e("a", 10), e("c", 1)], now);
    expect(r.map((x) => x.id)).toEqual(["c", "a"]);
  });
});
