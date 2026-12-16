import { describe, expect, it } from "vitest";
import { conflictosDeTurno, docUrl, mediosPara, parseArticles } from "../scripts/lib/news";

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
      "https://api.gdeltproject.org/api/v2/doc/doc?query=%22Sudan%22%20RSF&mode=artlist&maxrecords=250&format=json&timespan=72h&sort=datedesc",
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

describe("parseArticles con medios permitidos", () => {
  it("solo deja pasar los medios de la lista, también con subdominio", () => {
    const r = parseArticles(
      cuerpo([
        art({ title: "a", url: "https://www.aljazeera.com/a", domain: "aljazeera.com" }),
        art({ title: "b", url: "https://english.wafa.ps/b", domain: "english.wafa.ps" }),
        art({ title: "c", url: "https://www.jpost.com/c", domain: "jpost.com" }),
        art({ title: "d", url: "https://fakealjazeera.com/d", domain: "fakealjazeera.com" }),
      ]),
      ["aljazeera.com", "wafa.ps"],
    );
    expect(r.map((n) => n.titulo)).toEqual(["a", "b"]);
  });
});

describe("mediosPara", () => {
  const medios = { confianza: ["reuters.com"], por_conflicto: { palestina: ["wafa.ps"] }, bloqueados: ["jpost.com"] };
  it("usa la lista del conflicto si la tiene y si no la general", () => {
    expect(mediosPara(medios, "palestina")).toEqual(["wafa.ps"]);
    expect(mediosPara(medios, "sudan")).toEqual(["reuters.com"]);
  });
});

describe("conflictosDeTurno", () => {
  const ids = ["palestina", "a", "b", "c", "d"];
  it("siempre incluye Palestina y otros tres que rotan con la hora", () => {
    expect(conflictosDeTurno(ids, 0)).toEqual(["palestina", "a", "b", "c"]);
    expect(conflictosDeTurno(ids, 1)).toEqual(["palestina", "d", "a", "b"]);
  });
  it("en unas pocas horas pasan todos", () => {
    const vistos = new Set([0, 1, 2].flatMap((h) => conflictosDeTurno(ids, h)));
    expect(vistos.size).toBe(5);
  });
  it("si hay menos conflictos que el turno, los pide todos una vez", () => {
    expect(conflictosDeTurno(["sudan"], 7)).toEqual(["sudan"]);
    expect(conflictosDeTurno(["palestina", "a"], 7)).toEqual(["palestina", "a"]);
  });
});
