import { describe, expect, it } from "vitest";
import { docUrl, parseArticles } from "../scripts/lib/news";

const art = (o: Partial<{ title: string; language: string; seendate: string; domain: string; url: string }>) => ({
  url: o.url ?? "https://example.org/x",
  title: o.title ?? "Titular",
  seendate: o.seendate ?? "20261216T053000Z",
  domain: o.domain ?? "example.org",
  language: o.language ?? "English",
});
const cuerpo = (arts: object[]) => JSON.stringify({ articles: arts });

describe("docUrl", () => {
  it("construye la consulta artlist de 72 h", () => {
    expect(docUrl('"Sudan" RSF')).toBe(
      "https://api.gdeltproject.org/api/v2/doc/doc?query=%22Sudan%22%20RSF&mode=artlist&maxrecords=75&format=json&timespan=72h&sort=datedesc",
    );
  });
});

describe("parseArticles", () => {
  it("convierte fecha, idioma y medio", () => {
    expect(parseArticles(cuerpo([art({ language: "Spanish", title: "Hola" })]))).toEqual([
      { titulo: "Hola", medio: "example.org", fecha: "2026-12-16T05:30:00.000Z", idioma: "es", url: "https://example.org/x" },
    ]);
  });
  it("descarta idiomas que no son español ni inglés", () => {
    expect(parseArticles(cuerpo([art({ language: "French" })]))).toEqual([]);
  });
  it("deduplica titulares iguales con distinto sufijo de medio", () => {
    const r = parseArticles(cuerpo([
      art({ title: "Children are dying  in Sudan – Winnipeg Free Press" }),
      art({ title: "children are dying in Sudan - AP News", url: "https://b.org" }),
    ]));
    expect(r).toHaveLength(1);
  });
  it("pone el español primero y luego ordena por fecha descendente", () => {
    const r = parseArticles(cuerpo([
      art({ title: "en viejo", seendate: "20261215T000000Z" }),
      art({ title: "en nuevo", seendate: "20261216T000000Z" }),
      art({ title: "es viejo", language: "Spanish", seendate: "20261214T000000Z" }),
    ]));
    expect(r.map((n) => n.titulo)).toEqual(["es viejo", "en nuevo", "en viejo"]);
  });
  it("devuelve como mucho 20", () => {
    const arts = Array.from({ length: 30 }, (_, i) => art({ title: `t${i}`, url: `https://e.org/${i}` }));
    expect(parseArticles(cuerpo(arts))).toHaveLength(20);
  });
  it("acepta una respuesta sin artículos", () => {
    expect(parseArticles("{}")).toEqual([]);
  });
  it("lanza un error con el aviso de límite de ritmo", () => {
    expect(() => parseArticles("Please limit requests to one every 5 seconds or contact ...")).toThrow(/GDELT/);
  });
});
