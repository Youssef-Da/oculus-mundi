import type { Categoria, Conflicto, Evento } from "../types";
import { etiquetaDe } from "./categorias";

export interface Filtro {
  horas: number;
  /** null: todas las categorías. */
  cats: Set<Categoria> | null;
}

export function filtrarEventos(evs: Evento[], f: Filtro, now: Date): Evento[] {
  const limite = now.getTime() - f.horas * 3600_000;
  return evs.filter((e) => Date.parse(e.fecha) >= limite && (!f.cats || f.cats.has(e.cat)));
}

const GRAVES = new Set<Categoria>(["masacre", "aereo", "explosion", "combate", "ataque"]);

/** Alertas de la campana: violencia grave de las últimas 24 h, la más reciente primero. */
export function alertas(evs: Evento[], now: Date, max = 80): Evento[] {
  return filtrarEventos(evs, { horas: 24, cats: GRAVES }, now)
    .sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha))
    .slice(0, max);
}

/** Texto de un evento: su titular, o "Categoría en Lugar". */
export function textoEvento(e: Evento): string {
  if (e.titulo) return e.titulo;
  const lugar = e.lugar.split(",")[0].trim();
  return lugar ? `${etiquetaDe(e.cat)} en ${lugar}` : etiquetaDe(e.cat);
}

const REGIONES = ["mediterraneo", "europa", "africa", "asia", "america"];
const INTENSIDAD = { alta: 0, media: 1, baja: 2 };

/** Palestina primero; después Mediterráneo, Europa y el resto; guerras antes que crimen; más intensos antes. */
export function ordenarConflictos(cs: Conflicto[]): Conflicto[] {
  const clave = (c: Conflicto) => [
    c.id === "palestina" ? 0 : 1,
    REGIONES.indexOf(c.region),
    c.tipo === "crimen" ? 1 : 0,
    INTENSIDAD[c.intensidad],
  ];
  return [...cs].sort((a, b) => {
    const ka = clave(a);
    const kb = clave(b);
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
    return a.nombre.localeCompare(b.nombre, "es");
  });
}

export type Resultado =
  | { tipo: "conflicto"; etiqueta: string; id: string }
  | { tipo: "lugar"; etiqueta: string; lon: number; lat: number };

const normal = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function buscar(q: string, cs: Conflicto[], evs: Evento[], max = 8): Resultado[] {
  const t = normal(q.trim());
  if (t.length < 2) return [];
  const out: Resultado[] = [];
  for (const c of cs) {
    if ([c.nombre, ...c.paises].some((x) => normal(x).includes(t))) out.push({ tipo: "conflicto", etiqueta: c.nombre, id: c.id });
  }
  const vistos = new Set<string>();
  for (const e of evs) {
    if (out.length >= max) break;
    if (!e.lugar || vistos.has(e.lugar) || !normal(e.lugar).includes(t)) continue;
    vistos.add(e.lugar);
    out.push({ tipo: "lugar", etiqueta: e.lugar, lon: e.lon, lat: e.lat });
  }
  return out.slice(0, max);
}

/** Eventos de la cinta: los más recientes con titular, sin repetir la misma noticia. */
export function paraCinta(evs: Evento[], max = 30): Evento[] {
  const vistos = new Set<string>();
  const out: Evento[] = [];
  for (const e of [...evs].sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha))) {
    if (!e.titulo || vistos.has(e.url) || vistos.has(e.titulo)) continue;
    vistos.add(e.url);
    vistos.add(e.titulo);
    out.push(e);
    if (out.length >= max) break;
  }
  return out;
}
