import type { Noticia } from "../../src/types";
import { dominioEn } from "./titulos";

export interface Medios {
  /** Medios de confianza para cualquier conflicto. */
  confianza: string[];
  /** Listas propias de algunos conflictos (sustituyen a la general). */
  por_conflicto: Record<string, string[]>;
  /** Medios descartados también como fuente de eventos. */
  bloqueados: string[];
}

export const mediosPara = (m: Medios, id: string): string[] => m.por_conflicto[id] ?? m.confianza;

/**
 * Conflictos cuyas noticias se piden en esta ejecución: `fijo` siempre y `porTurno` más,
 * rotando con la hora para no chocar con el límite de ritmo de GDELT.
 */
export function conflictosDeTurno(ids: string[], hora: number, porTurno = 3, fijo = "palestina"): string[] {
  const otros = ids.filter((id) => id !== fijo);
  const n = Math.min(porTurno, otros.length);
  const inicio = otros.length ? (hora * porTurno) % otros.length : 0;
  const turno = Array.from({ length: n }, (_, i) => otros[(inicio + i) % otros.length]);
  return ids.includes(fijo) ? [fijo, ...turno] : turno;
}

const IDIOMAS: Record<string, Noticia["idioma"]> = { Spanish: "es", English: "en" };
const MAX = 20;

export function docUrl(terms: string): string {
  return (
    "https://api.gdeltproject.org/api/v2/doc/doc?query=" +
    encodeURIComponent(terms) +
    "&mode=artlist&maxrecords=250&format=json&timespan=72h&sort=datedesc"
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

export function parseArticles(body: string, permitidos?: readonly string[]): Noticia[] {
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
    if (permitidos && !dominioEn(a.url, permitidos)) continue;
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
