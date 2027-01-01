import { describe, expect, it } from "vitest";
import { coincide, leerCanal, noticiasDe } from "../scripts/lib/rss";
import type { Noticia } from "../src/types";

const rss = (items: string) => `<?xml version="1.0"?><rss version="2.0"><channel><title>Medio</title><link>https://e.org</link>${items}</channel></rss>`;

describe("leerCanal", () => {
  it("lee un RSS 2.0 con CDATA, entidades y HTML en la descripción", () => {
    const xml = rss(`<item>
      <title><![CDATA[Israel&#8217;s army raids Jenin &amp; Tubas]]></title>
      <link>https://www.e.org/a?x=1&amp;y=2</link>
      <pubDate>Wed, 16 Dec 2026 15:20:00 +0000</pubDate>
      <description>&lt;p&gt;Colonos atacan una aldea&lt;/p&gt; cerca de Nablus</description>
    </item>`);
    expect(leerCanal(xml)).toEqual([
      { titulo: "Israel’s army raids Jenin & Tubas", url: "https://www.e.org/a?x=1&y=2", fecha: "2026-12-16T15:20:00.000Z", texto: "Colonos atacan una aldea cerca de Nablus" },
    ]);
  });

  it("lee Atom con el enlace en href", () => {
    const xml = `<feed xmlns="http://www.w3.org/2005/Atom"><title>M</title><link href="https://e.org/"/>
      <entry><title type="html">Título</title><link rel="alternate" type="text/html" href="https://e.org/n"/>
      <updated>2026-12-16T10:00:00Z</updated><summary>Resumen</summary></entry></feed>`;
    expect(leerCanal(xml)).toEqual([{ titulo: "Título", url: "https://e.org/n", fecha: "2026-12-16T10:00:00.000Z", texto: "Resumen" }]);
  });

  it("lee RDF con dc:date y prefiere el enlace original de feedburner", () => {
    const xml = `<rdf:RDF><item rdf:about="x"><title>T</title><link>https://feeds.f.com/z</link>
      <feedburner:origLink>https://e.org/real</feedburner:origLink><dc:date>2026-12-16T09:30:00+01:00</dc:date></item></rdf:RDF>`;
    expect(leerCanal(xml)).toEqual([{ titulo: "T", url: "https://e.org/real", fecha: "2026-12-16T08:30:00.000Z", texto: "" }]);
  });

  it("descarta entradas sin titular, sin enlace válido o sin fecha", () => {
    const xml = rss(`
      <item><title></title><link>https://e.org/1</link><pubDate>Wed, 16 Dec 2026 15:20:00 GMT</pubDate></item>
      <item><title>Sin enlace</title><pubDate>Wed, 16 Dec 2026 15:20:00 GMT</pubDate></item>
      <item><title>Enlace raro</title><link>javascript:alert(1)</link><pubDate>Wed, 16 Dec 2026 15:20:00 GMT</pubDate></item>
      <item><title>Sin fecha</title><link>https://e.org/2</link></item>`);
    expect(leerCanal(xml)).toEqual([]);
  });

  it("entiende fechas con guion entre el día y la hora", () => {
    const xml = rss("<item><title>T</title><link>https://e.org/1</link><pubDate>16 December 2026 - 19:00</pubDate></item>");
    expect(leerCanal(xml)).toHaveLength(1);
  });

  it("entiende las fechas en italiano (Il Mattino)", () => {
    const xml = "<rss><item><title>A</title><link>https://a.it/1</link><pubDate>ven, 01 gen 2027 10:06:42 +0100</pubDate></item></rss>";
    expect(leerCanal(xml)[0].fecha).toBe("2027-01-01T09:06:42.000Z");
  });
  it("si el canal no da fechas, usa la del enlace (Le Parisien)", () => {
    const xml = "<rss><item><title>A</title><link>https://www.leparisien.fr/faits-divers/un-crs-blesse-a-nice-31-12-2026-S7GEOY3P.php</link></item></rss>";
    expect(leerCanal(xml)[0].fecha).toBe("2026-12-31T12:00:00.000Z");
  });
  it("si no es un canal, no devuelve nada", () => {
    expect(leerCanal("<html><body>Not found</body></html>")).toEqual([]);
  });
});

describe("coincide", () => {
  const palestina = '(Gaza OR "West Bank" OR Cisjordania OR Palestinians OR palestinos) (Israel OR Israeli OR settlers OR colonos)';

  it("exige un término de cada grupo", () => {
    expect(coincide(palestina, "Israeli settlers attack village in the West Bank")).toBe(true);
    expect(coincide(palestina, "Ataque de colonos en Cisjordania")).toBe(true);
    expect(coincide(palestina, "Rain in the West Bank")).toBe(false);
    expect(coincide(palestina, "Israel signs a trade deal")).toBe(false);
  });

  it("busca palabras completas, sin mayúsculas ni tildes, y admite el plural", () => {
    const q = "(Sweden OR Suecia) (gang OR tiroteo)";
    expect(coincide(q, "SUECIA: nuevo TIROTEO en Malmö")).toBe(true);
    expect(coincide(q, "Sweden's gangs recruit teenagers")).toBe(true);
    expect(coincide("(Mali OR Malí) (JNIM)", "Un ataque del JNIM en Mali")).toBe(true);
    expect(coincide("(Niger) (jihadist)", "Nigeria jihadist attack")).toBe(false);
    expect(coincide("(Iran) (war)", "Iranian warships")).toBe(false);
  });

  it("acepta un término suelto como grupo y frases entre comillas", () => {
    const q = 'Somalia ("al-Shabaab" OR Mogadishu)';
    expect(coincide(q, "Al-Shabaab attack near Mogadishu, Somalia")).toBe(true);
    expect(coincide(q, "Somalia: al Shabaab")).toBe(false);
  });
});

const n = (o: Partial<Noticia>): Noticia => ({ titulo: "t", medio: "e.org", fecha: "2026-12-16T10:00:00.000Z", idioma: "en", url: "https://e.org/t", ...o });

describe("noticiasDe", () => {
  const now = new Date("2026-12-16T16:00:00Z");
  const q = "(Sudan) (RSF)";
  const entrada = (titulo: string, url: string, fecha = "2026-12-16T12:00:00.000Z", idioma: "es" | "en" = "en") => ({ titulo, url, fecha, texto: "", idioma });

  it("se queda con las que coinciden y son de medios permitidos, con el dominio como medio", () => {
    const r = noticiasDe(
      [entrada("RSF shell El Fasher, Sudan", "https://www.e.org/1"), entrada("RSF in Sudan", "https://malo.org/2"), entrada("Weather", "https://e.org/3")],
      q, ["e.org"], [], now,
    );
    expect(r).toEqual([n({ titulo: "RSF shell El Fasher, Sudan", url: "https://www.e.org/1", fecha: "2026-12-16T12:00:00.000Z" })]);
  });

  it("el lugar tiene que estar en el titular; el resto puede estar en el resumen", () => {
    const r = noticiasDe([{ ...entrada("Fighting in Sudan", "https://e.org/1"), texto: "The RSF advanced" }], q, ["e.org"], [], now);
    expect(r).toHaveLength(1);
    const deRebote = noticiasDe([{ ...entrada("Trump's week", "https://e.org/2"), texto: "Also, the RSF in Sudan" }], q, ["e.org"], [], now);
    expect(deRebote).toEqual([]);
  });

  it("solo mira el principio del resumen", () => {
    const texto = `${"x ".repeat(200)} RSF`;
    expect(noticiasDe([{ ...entrada("Fighting in Sudan", "https://e.org/1"), texto }], q, ["e.org"], [], now)).toEqual([]);
  });

  it("usa el contexto del canal (el país de un medio local)", () => {
    const local = { ...entrada("RSF shell El Fasher", "https://e.org/1"), contexto: "Sudan" };
    expect(noticiasDe([local], q, ["e.org"], [], now)).toHaveLength(1);
  });

  it("suma las ya publicadas, sin repetir enlace ni titular, y quita las de más de 7 días", () => {
    const previas = [
      n({ titulo: "Old RSF news", url: "https://e.org/old", fecha: "2026-12-14T00:00:00.000Z" }),
      n({ titulo: "Muy vieja", url: "https://e.org/vieja", fecha: "2026-12-01T00:00:00.000Z" }),
      n({ titulo: "Repetida", url: "https://e.org/1", fecha: "2026-12-16T12:00:00.000Z" }),
    ];
    const r = noticiasDe([entrada("RSF Sudan", "https://e.org/1"), entrada("rsf  sudan", "https://e.org/otra")], q, ["e.org"], previas, now);
    expect(r.map((x) => x.url)).toEqual(["https://e.org/1", "https://e.org/old"]);
  });

  it("pone el español primero, luego por fecha, como mucho 20, y no admite fechas futuras", () => {
    const entradas = [
      entrada("RSF Sudan en viejo", "https://e.org/a", "2026-12-15T00:00:00.000Z"),
      entrada("RSF Sudan en futuro", "https://e.org/b", "2026-12-17T00:00:00.000Z"),
      entrada("RSF Sudán es", "https://e.org/c", "2026-12-14T00:00:00.000Z", "es"),
      ...Array.from({ length: 30 }, (_, i) => entrada(`RSF Sudan ${i}`, `https://e.org/x${i}`, "2026-12-10T00:00:00.000Z")),
    ];
    const r = noticiasDe(entradas, q, ["e.org"], [], now);
    expect(r).toHaveLength(20);
    expect(r.slice(0, 3).map((x) => x.titulo)).toEqual(["RSF Sudán es", "RSF Sudan en futuro", "RSF Sudan en viejo"]);
    expect(r[1].fecha).toBe(now.toISOString());
  });
});

describe("homónimos", () => {
  const ahora = new Date("2027-01-01T12:00:00Z");
  const e = (titulo: string, idioma: "en" | "es" | "it") => ({ titulo, url: `https://a.org/${encodeURIComponent(titulo)}`, fecha: "2027-01-01T10:00:00.000Z", texto: "", idioma });
  it("«Roma» en inglés es el pueblo gitano, no la ciudad", () => {
    expect(noticiasDe([e("Man shoots dead 9-year-old Roma girl in Hungary", "en")], "(Roma OR Rome) (shooting OR shoots)", ["a.org"], [], ahora)).toHaveLength(0);
    expect(noticiasDe([e("Rome shooting: man shoots two", "en"), e("Roma, sparatoria a Centocelle", "it")], "(Roma OR Rome) (shooting OR sparatoria)", ["a.org"], [], ahora)).toHaveLength(2);
  });
  it("«irán» en minúscula es el verbo, no el país, también en lo ya publicado", () => {
    const verbo = "Feijóo anuncia una ronda a la que Junts y BNG tampoco irán";
    const previa = { titulo: verbo, medio: "a.org", fecha: "2026-12-31T10:00:00.000Z", idioma: "es" as const, url: "https://a.org/previa" };
    expect(noticiasDe([e(verbo, "es")], "(Irán OR Iran)", ["a.org"], [previa], ahora)).toHaveLength(0);
    expect(noticiasDe([e("Irán advierte a Trump", "es")], "(Irán OR Iran)", ["a.org"], [], ahora)).toHaveLength(1);
  });
});
