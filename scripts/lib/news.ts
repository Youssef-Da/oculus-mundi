import type { Noticia } from "../../src/types";

const IDIOMAS: Record<string, Noticia["idioma"]> = { Spanish: "es", English: "en" };
const MAX = 20;

export function docUrl(terms: string): string {
  return (
    "https://api.gdeltproject.org/api/v2/doc/doc?query=" +
    encodeURIComponent(terms) +
    "&mode=artlist&maxrecords=75&format=json&timespan=72h&sort=datedesc"
  );
}

function normalizar(titulo: string): string {
  return titulo
    .replace(/\s+[–—-]\s+[^–—-]+$/, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function fechaIso(seendate: string): string {
  const m = seendate.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
  if (!m) return "";
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6])).toISOString();
}

export function parseArticles(body: string): Noticia[] {
  let json: any;
  try {
    json = JSON.parse(body);
  } catch {
    throw new Error(`GDELT no devolvió JSON: ${body.slice(0, 80)}`);
  }
  const vistos = new Set<string>();
  const out: Noticia[] = [];
  for (const a of json?.articles ?? []) {
    const idioma = IDIOMAS[a?.language];
    if (!idioma || typeof a.title !== "string" || typeof a.url !== "string") continue;
    const fecha = fechaIso(a.seendate ?? "");
    if (Number.isNaN(Date.parse(fecha))) continue;
    const clave = normalizar(a.title);
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    out.push({ titulo: a.title.trim(), medio: a.domain ?? "", fecha, idioma, url: a.url });
  }
  out.sort((a, b) => (a.idioma === b.idioma ? Date.parse(b.fecha) - Date.parse(a.fecha) : a.idioma === "es" ? -1 : 1));
  return out.slice(0, MAX);
}
