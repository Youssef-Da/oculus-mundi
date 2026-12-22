import { describe, expect, it } from "vitest";
import { agruparPorPunto, alertas, lugarDe, buscar, filtrarEventos, ordenarConflictos, paraCinta, textoEvento } from "../src/lib/filtros";
import type { Conflicto, Evento } from "../src/types";

const now = new Date("2026-12-16T14:00:00Z");
const ev = (o: Partial<Evento>): Evento => ({
  id: "x", fecha: "2026-12-16T13:00:00.000Z", lat: 1, lon: 1, cat: "combate", codigo: "193", pais: "sd",
  lugar: "Khartoum, Khartoum, Sudan", titulo: null, url: "https://e.org", n: 1, conflicto: null, ...o,
});
const cf = (o: Partial<Conflicto>): Conflicto =>
  ({ id: "x", nombre: "X", paises: ["X"], intensidad: "media", region: "africa", tipo: "guerra", ...o }) as Conflicto;

describe("filtrarEventos", () => {
  const evs = [
    ev({ id: "a", fecha: "2026-12-16T12:00:00.000Z" }),
    ev({ id: "b", fecha: "2026-12-15T10:00:00.000Z", cat: "protesta" }),
    ev({ id: "c", fecha: "2026-12-13T10:00:00.000Z" }),
  ];
  it("recorta por horas", () => {
    expect(filtrarEventos(evs, { horas: 24, cats: null }, now).map((e) => e.id)).toEqual(["a"]);
    expect(filtrarEventos(evs, { horas: 72, cats: null }, now).map((e) => e.id)).toEqual(["a", "b"]);
  });
  it("recorta por categorías", () => {
    expect(filtrarEventos(evs, { horas: 72, cats: new Set(["protesta"]) }, now).map((e) => e.id)).toEqual(["b"]);
  });
});

describe("alertas", () => {
  it("solo violencia grave de las últimas 24 h, la más reciente primero", () => {
    const r = alertas(
      [
        ev({ id: "viejo", fecha: "2026-12-15T10:00:00.000Z", cat: "masacre" }),
        ev({ id: "protesta", cat: "protesta" }),
        ev({ id: "detencion", cat: "detencion" }),
        ev({ id: "aereo", fecha: "2026-12-16T11:00:00.000Z", cat: "aereo" }),
        ev({ id: "combate", fecha: "2026-12-16T13:30:00.000Z" }),
      ],
      now,
    );
    expect(r.map((e) => e.id)).toEqual(["combate", "aereo"]);
  });
});

describe("textoEvento", () => {
  it("usa el titular si lo hay", () => {
    expect(textoEvento(ev({ titulo: "Rsf shells market" }))).toBe("Rsf shells market");
  });
  it("si no, la categoría y el lugar corto", () => {
    expect(textoEvento(ev({ cat: "aereo" }))).toBe("Ataque aéreo o con drones en Khartoum");
    expect(textoEvento(ev({ lugar: "" }))).toBe("Combate");
  });
});

describe("ordenarConflictos", () => {
  it("Palestina primero, luego Mediterráneo, Europa y el resto; guerras antes que crimen; más intensos antes", () => {
    const r = ordenarConflictos([
      cf({ id: "haiti", region: "america", intensidad: "alta" }),
      cf({ id: "suecia", region: "europa", tipo: "crimen" }),
      cf({ id: "ucrania", region: "europa", intensidad: "alta" }),
      cf({ id: "libia", region: "mediterraneo", intensidad: "media" }),
      cf({ id: "libano", region: "mediterraneo", intensidad: "alta" }),
      cf({ id: "palestina", region: "mediterraneo", intensidad: "alta" }),
      cf({ id: "sudan", region: "africa", intensidad: "alta" }),
    ]);
    expect(r.map((c) => c.id)).toEqual(["palestina", "libano", "libia", "ucrania", "suecia", "sudan", "haiti"]);
  });
});

describe("buscar", () => {
  const cs = [cf({ id: "libano", nombre: "Líbano", paises: ["Líbano"] }), cf({ id: "sudan", nombre: "Sudán", paises: ["Sudán"] })];
  const evs = [ev({ id: "1", lugar: "Nabatieh, Liban-Sud, Lebanon", lat: 33.38, lon: 35.48 }), ev({ id: "2", lugar: "Nabatieh, Liban-Sud, Lebanon" })];
  it("encuentra conflictos sin importar tildes ni mayúsculas", () => {
    expect(buscar("libano", cs, evs).map((r) => r.etiqueta)).toEqual(["Líbano"]);
  });
  it("encuentra lugares de los eventos, sin repetirlos", () => {
    const r = buscar("naba", cs, evs);
    expect(r).toEqual([{ tipo: "lugar", etiqueta: "Nabatieh, Liban-Sud, Lebanon", lon: 35.48, lat: 33.38 }]);
  });
  it("menos de dos letras no busca", () => {
    expect(buscar("l", cs, evs)).toEqual([]);
  });
});

describe("paraCinta", () => {
  it("no repite la misma noticia y prefiere los eventos con titular", () => {
    const r = paraCinta([
      ev({ id: "1", url: "https://a.org/1", titulo: "Uno" }),
      ev({ id: "2", url: "https://a.org/1", titulo: "Uno", lugar: "Otro" }),
      ev({ id: "3", url: "https://a.org/2", titulo: null, fecha: "2026-12-16T13:30:00.000Z" }),
      ev({ id: "4", url: "https://a.org/3", titulo: "Tres", fecha: "2026-12-16T12:00:00.000Z" }),
    ]);
    expect(r.map((e) => e.id)).toEqual(["1", "4"]);
  });
  it("como mucho `max`", () => {
    const evs = Array.from({ length: 50 }, (_, i) => ev({ id: String(i), url: `https://a.org/${i}`, titulo: `t${i}` }));
    expect(paraCinta(evs, 30)).toHaveLength(30);
  });
  it("prefiere los eventos de un conflicto y los graves, y los muestra por fecha", () => {
    const hora = (h: number) => `2026-12-16T${String(h).padStart(2, "0")}:00:00.000Z`;
    const r = paraCinta(
      [
        ev({ id: "suceso", url: "https://a.org/1", titulo: "Suceso local", fecha: hora(15) }),
        ev({ id: "guerra", url: "https://a.org/2", titulo: "Combate en Sudán", conflicto: "sudan", fecha: hora(10) }),
        ev({ id: "bomba", url: "https://a.org/3", titulo: "Explosión", cat: "explosion", fecha: hora(12) }),
        ev({ id: "otro", url: "https://a.org/4", titulo: "Otro suceso", fecha: hora(14) }),
      ],
      2,
    );
    expect(r.map((e) => e.id)).toEqual(["bomba", "guerra"]);
  });
});

describe("agruparPorPunto", () => {
  it("junta en un marcador los grupos del mismo lugar, con el más grave delante", () => {
    const r = agruparPorPunto([
      ev({ id: "a", lat: 31.42, lon: 34.33, cat: "combate", n: 2, fecha: "2026-12-16T10:00:00.000Z" }),
      ev({ id: "b", lat: 31.42, lon: 34.33, cat: "masacre", n: 1, fecha: "2026-12-15T10:00:00.000Z" }),
      ev({ id: "c", lat: 31.42, lon: 34.33, cat: "protesta", n: 5, fecha: "2026-12-16T12:00:00.000Z" }),
      ev({ id: "d", lat: 15.5, lon: 32.5, cat: "aereo", n: 1 }),
    ]);
    expect(r).toHaveLength(2);
    const gaza = r.find((p) => p.lat === 31.42)!;
    expect(gaza.ids).toEqual(["b", "a", "c"]);
    expect(gaza.cat).toBe("masacre");
    expect(gaza.n).toBe(8);
    expect(gaza.fecha).toBe("2026-12-16T12:00:00.000Z");
    expect(r.find((p) => p.lat === 15.5)!.ids).toEqual(["d"]);
  });
  it("une las noticias de prensa a un marcador de GDELT cercano", () => {
    const r = agruparPorPunto([
      ev({ id: "g", lat: 48.8667, lon: 2.3333, cat: "detencion" }),
      ev({ id: "p", lat: 48.853, lon: 2.349, cat: "protesta", codigo: "prensa" }),
      ev({ id: "q", lat: 43.3, lon: 5.37, cat: "protesta", codigo: "prensa" }),
    ]);
    expect(r.map((p) => p.ids)).toEqual([["g", "p"], ["q"]]);
  });
});

describe("lugarDe", () => {
  it("en Palestina no muestra la etiqueta «Israel» de GDELT", () => {
    expect(lugarDe(ev({ pais: "ps", lugar: "Gaza City, Israel (general), Israel" }))).toBe("Gaza City, Palestina");
    expect(lugarDe(ev({ pais: "ps", lugar: "Jenin, West Bank, Israel" }))).toBe("Jenin, Cisjordania, Palestina");
    expect(lugarDe(ev({ pais: "ps", lugar: "Israel" }))).toBe("Palestina");
  });
  it("fuera de Palestina deja el lugar tal cual", () => {
    expect(lugarDe(ev({ pais: "sd", lugar: "Khartoum, Khartoum, Sudan" }))).toBe("Khartoum, Khartoum, Sudan");
  });
});

describe("buscar con lugares de Palestina", () => {
  it("muestra y encuentra el lugar corregido", () => {
    const r = buscar("palestina", [], [ev({ pais: "ps", lugar: "Gaza City, Israel (general), Israel" })]);
    expect(r).toEqual([{ tipo: "lugar", etiqueta: "Gaza City, Palestina", lon: 1, lat: 1 }]);
  });
});

describe("buscar con muchos países parecidos", () => {
  it("lo que se llama así va delante de lo que solo coincide por una región", () => {
    const paises = Array.from({ length: 10 }, (_, i) => ({ iso: `p${i}`, nombre: `País ${i}`, regiones: [{ nombre: "Frontera con Siria" }] }));
    const r = buscar("siria", [cf({ id: "siria", nombre: "Siria", paises: ["Siria"] })], [], 8, paises);
    expect(r).toHaveLength(8);
    expect(r[0]).toEqual({ tipo: "conflicto", etiqueta: "Siria", id: "siria" });
  });
});
