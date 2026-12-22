import type { Categoria, Conflicto, Evento } from "../types";
import { CATEGORIAS, etiquetaDe } from "./categorias";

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
  | { tipo: "pais"; etiqueta: string; id: string }
  | { tipo: "lugar"; etiqueta: string; lon: number; lat: number };

const normal = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function buscar(q: string, cs: Conflicto[], evs: Evento[], max = 8, paises: { iso: string; nombre: string; regiones: { nombre: string }[] }[] = []): Resultado[] {
  const t = normal(q.trim());
  if (t.length < 2) return [];
  // Primero lo que se llama así, luego lo que empieza así, lo que lo contiene y, al final, lo que coincide por una de sus
  // regiones o países: si no, los países con alguna región parecida dejaban fuera al conflicto buscado.
  const rango = (nombre: string, otros: string[]) => {
    const x = normal(nombre);
    return x === t ? 0 : x.startsWith(t) ? 1 : x.includes(t) ? 2 : otros.some((o) => normal(o).includes(t)) ? 3 : -1;
  };
  const conRango: { r: number; x: Resultado }[] = [
    ...paises.map((p) => ({ r: rango(p.nombre, p.regiones.map((r) => r.nombre)), x: { tipo: "pais" as const, etiqueta: p.nombre, id: p.iso } })),
    ...cs.map((c) => ({ r: rango(c.nombre, c.paises), x: { tipo: "conflicto" as const, etiqueta: c.nombre, id: c.id } })),
  ];
  const out: Resultado[] = conRango
    .filter(({ r }) => r >= 0)
    .sort((a, b) => a.r - b.r)
    .map(({ x }) => x);
  const vistos = new Set<string>();
  for (const e of evs) {
    if (out.length >= max) break;
    const lugar = lugarDe(e);
    if (!lugar || vistos.has(lugar) || !normal(lugar).includes(t)) continue;
    vistos.add(lugar);
    out.push({ tipo: "lugar", etiqueta: lugar, lon: e.lon, lat: e.lat });
  }
  return out.slice(0, max);
}

/** Categorías que, fuera de un conflicto, merecen la cinta. GDELT mete mucho suceso local en «combate» o «detención». */
const GRAVES_CINTA = new Set<Categoria>(["masacre", "aereo", "explosion"]);

/**
 * Eventos de la cinta, sin repetir la misma noticia: primero los de los conflictos del mapa,
 * luego los graves de cualquier lugar y, si faltan, el resto. Se muestran del más reciente al más antiguo.
 */
export function paraCinta(evs: Evento[], max = 30): Evento[] {
  const vistos = new Set<string>();
  const unicos: Evento[] = [];
  for (const e of [...evs].sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha))) {
    if (!e.titulo || vistos.has(e.url) || vistos.has(e.titulo)) continue;
    vistos.add(e.url);
    vistos.add(e.titulo);
    unicos.push(e);
  }
  const nivel = (e: Evento) => (e.conflicto ? 0 : GRAVES_CINTA.has(e.cat) ? 1 : 2);
  const elegidos = new Set<Evento>();
  for (const n of [0, 1, 2])
    for (const e of unicos) {
      if (elegidos.size >= max) break;
      if (nivel(e) === n) elegidos.add(e);
    }
  return unicos.filter((e) => elegidos.has(e));
}

export interface Punto {
  lat: number;
  lon: number;
  /** Grupos de este lugar, del más grave al menos (y, a igual gravedad, el más numeroso). */
  ids: string[];
  cat: Categoria;
  pais: string | null;
  /** Total de eventos del lugar. */
  n: number;
  /** Fecha del más reciente. */
  fecha: string;
}

const GRAVEDAD = new Map(CATEGORIAS.map((c, i) => [c.id, i]));

/** Un marcador por lugar: los grupos con las mismas coordenadas se apilarían y no se podrían pulsar. */
export function agruparPorPunto(evs: Evento[]): Punto[] {
  const puntos = new Map<string, Evento[]>();
  const poner = (k: string, e: Evento) => {
    const l = puntos.get(k);
    if (l) l.push(e);
    else puntos.set(k, [e]);
  };
  // Primero los eventos de GDELT, en su lugar exacto.
  for (const e of evs) if (e.codigo !== "prensa") poner(`${e.lat},${e.lon}`, e);
  // Las noticias de prensa van al centro de su ciudad: si hay eventos a menos de ~10 km, se unen a ese marcador para no
  // tapar uno con otro (el París de GDELT y el de la prensa están a 2 km).
  const gdelt = [...puntos.entries()].map(([k, l]) => ({ k, lat: l[0].lat, lon: l[0].lon }));
  for (const e of evs) {
    if (e.codigo !== "prensa") continue;
    const cerca = gdelt.find((p) => Math.abs(p.lat - e.lat) < 0.1 && Math.abs(p.lon - e.lon) < 0.1);
    poner(cerca ? cerca.k : `${e.lat},${e.lon}`, e);
  }
  return [...puntos.values()].map((l) => {
    l.sort((a, b) => (GRAVEDAD.get(a.cat) ?? 9) - (GRAVEDAD.get(b.cat) ?? 9) || b.n - a.n);
    return {
      lat: l[0].lat,
      lon: l[0].lon,
      ids: l.map((e) => e.id),
      cat: l[0].cat,
      pais: l[0].pais,
      n: l.reduce((t, e) => t + e.n, 0),
      fecha: l.reduce((m, e) => (e.fecha > m ? e.fecha : m), l[0].fecha),
    };
  });
}

/** Lugar para mostrar. En Palestina, GDELT etiqueta Gaza y Cisjordania como «Israel»: se corrige. */
export function lugarDe(e: Evento): string {
  if (e.pais !== "ps" || !e.lugar) return e.lugar;
  const partes = e.lugar
    .split(",")
    .map((p) => p.trim())
    .filter((p) => p && p !== "Israel (general)")
    .map((p) => (p === "Israel" ? "Palestina" : p === "West Bank" ? "Cisjordania" : p));
  return partes.filter((p, i) => partes.indexOf(p) === i).join(", ");
}
