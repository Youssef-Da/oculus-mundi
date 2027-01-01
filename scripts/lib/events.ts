import type { Categoria, Conflicto, Evento } from "../../src/types";
import { buscadorDeConflicto, fipsAIso } from "./paises";
import { clasificar, segunPais, tieneContexto } from "./clasificar";
import { dominioEn, esDeportes, tituloDesdeUrl } from "./titulos";

/** Evento suelto de GDELT, antes de agruparlo. */
export type EventoCrudo = Omit<Evento, "n" | "conflicto">;

/** Código CAMEO → categoría del radar (null: no se muestra). */
export function categoriaDe(codigo: string): Categoria | null {
  if (codigo.startsWith("195")) return "aereo";
  if (codigo.startsWith("19")) return "combate";
  if (codigo.startsWith("183")) return "explosion";
  if (codigo.startsWith("18")) return "ataque";
  if (codigo.startsWith("20")) return "masacre";
  if (codigo === "173" || codigo.startsWith("173") || codigo.startsWith("175")) return "detencion";
  if (codigo.startsWith("145")) return "disturbios";
  if (codigo.startsWith("14")) return "protesta";
  // Diplomacia: reunirse o negociar (036, 04x), cooperación diplomática y acuerdos (05x), ayuda (07x),
  // alivio de sanciones y treguas (085-087x), ruptura de relaciones, sanciones y expulsiones (161-166x).
  if (/^(036|04[2-6]|05[1-7]|07[0-5]|08[5-7]|16[1-6])/.test(codigo)) return "diplomacia";
  return null;
}

/** Fecha que aparece en la ruta de una URL (/2015/02/, /2026-12-17/, /20261217/), o null. */
export function fechaEnUrl(url: string): Date | null {
  let ruta: string;
  try {
    ruta = new URL(url).pathname;
  } catch {
    return null;
  }
  const m = ruta.match(/(?:^|[/_-])((?:19|20)\d\d)(?:[/_-]?(0[1-9]|1[0-2]))?(?:[/_-]?(0[1-9]|[12]\d|3[01]))?(?=[/_.-]|$)/);
  if (!m) return null;
  return new Date(Date.UTC(+m[1], m[2] ? +m[2] - 1 : 11, m[3] ? +m[3] : m[2] ? 28 : 31));
}

/** Un artículo más antiguo que esto respecto a cuándo lo procesó GDELT no es un evento de ahora. */
const ANTIGUEDAD_MAX = 10 * 24 * 3600_000;
const COLUMNAS = 61;

/** "YYYYMMDDHHMMSS" (UTC) → Date */
function marcaADate(m: string): Date {
  return new Date(
    Date.UTC(+m.slice(0, 4), +m.slice(4, 6) - 1, +m.slice(6, 8), +m.slice(8, 10), +m.slice(10, 12), +m.slice(12, 14)),
  );
}

function dateAMarca(d: Date): string {
  return d.toISOString().replace(/[-:T]/g, "").slice(0, 14);
}

/** URLs del último fichero de eventos de GDELT y de los `count - 1` anteriores. */
export function exportUrls(lastUpdateTxt: string, count = 4): string[] {
  const m = lastUpdateTxt.match(/https?:\/\/(\S+?)\/(\d{14})\.export\.CSV\.zip/);
  if (!m) throw new Error("lastupdate.txt sin fichero de eventos");
  const [, base, marca] = m;
  const inicio = marcaADate(marca).getTime();
  return Array.from({ length: count }, (_, i) => {
    const t = dateAMarca(new Date(inicio - i * 15 * 60_000));
    return `https://${base}/${t}.export.CSV.zip`;
  });
}

/**
 * Cuántos ficheros de 15 min hay que pedir para cubrir el hueco desde la última
 * actualización publicada (las ejecuciones programadas de GitHub a veces se saltan).
 */
export function ficherosPendientes(ultimaIso: string | null, now: Date): number {
  const MAX = 96;
  if (!ultimaIso || Number.isNaN(Date.parse(ultimaIso))) return MAX;
  const hueco = Math.ceil((now.getTime() - Date.parse(ultimaIso)) / (15 * 60_000)) + 1;
  return Math.min(MAX, Math.max(4, hueco));
}

export function parseEventsCsv(text: string, bloqueados: readonly string[] = []): EventoCrudo[] {
  const out: EventoCrudo[] = [];
  for (const linea of text.split("\n")) {
    const c = linea.replace(/\r$/, "").split("\t");
    if (c.length < COLUMNAS) continue;
    // Solo el evento principal de cada artículo: los secundarios suelen ser metáforas o contexto.
    if (c[25] !== "1") continue;
    // ActionGeo_Type 1 = solo se sabe el país: GDELT lo pone en su centro, donde no ha pasado nada.
    if (c[51] === "1") continue;
    const cruda = categoriaDe(c[26]);
    if (!cruda) continue;
    if (c[56] === "" || c[57] === "") continue;
    const lat = Number(c[56]);
    const lon = Number(c[57]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !/^\d{14}$/.test(c[59])) continue;
    if ((bloqueados.length && dominioEn(c[60], bloqueados)) || esDeportes(c[60])) continue;
    // Artículos viejos que GDELT vuelve a leer (una noticia de 2014 no es de hoy): por la fecha del evento
    // (SQLDATE) y por la fecha de la URL, si la tiene.
    const añadido = marcaADate(c[59]).getTime();
    const sql = /^\d{8}$/.test(c[1]) ? Date.UTC(+c[1].slice(0, 4), +c[1].slice(4, 6) - 1, +c[1].slice(6, 8)) : añadido;
    const enUrl = fechaEnUrl(c[60]);
    if (añadido - sql > ANTIGUEDAD_MAX || (enUrl && añadido - enUrl.getTime() > ANTIGUEDAD_MAX)) continue;
    const titulo = tituloDesdeUrl(c[60]);
    const clase = clasificar(cruda, titulo);
    if (!clase) continue;
    const pais = fipsAIso(c[53]);
    const cat = segunPais(clase, pais);
    out.push({
      id: c[0],
      fecha: marcaADate(c[59]).toISOString(),
      lat,
      lon,
      cat,
      codigo: c[26],
      pais,
      lugar: c[52],
      titulo,
      url: c[60],
    });
  }
  return out;
}

/**
 * Fuera de las guerras (también en los focos de crimen) un hecho violento solo cuenta con contexto político,
 * armado o de crimen organizado en el titular: si no, es un suceso local (un atraco en Texas, un juicio en
 * Melbourne, «la policía de Bombay prohíbe los drones»). Dentro de una guerra se aceptan también los eventos
 * sin titular legible. La diplomacia ya trae su propio vocabulario.
 */
function aceptable(cat: Categoria, titulo: string | null, c: Conflicto | undefined): boolean {
  if (c !== undefined && c.tipo !== "crimen") return true;
  if (!titulo) return false;
  return cat === "diplomacia" || tieneContexto(titulo);
}

/** Une los eventos del mismo lugar, categoría y día; varios eventos de la misma noticia cuentan una vez. */
export function agrupar(crudos: EventoCrudo[], conflicts: Conflicto[]): Evento[] {
  const conflictoDe = buscadorDeConflicto(conflicts);
  const urls = new Set<string>();
  const grupos = new Map<string, Evento>();
  for (const e of crudos) {
    const c = conflictoDe(e.lat, e.lon, e.pais);
    if (!aceptable(e.cat, e.titulo, c)) continue;
    const id = `${e.lat.toFixed(2)},${e.lon.toFixed(2)},${e.cat},${e.fecha.slice(0, 10).replace(/-/g, "")}`;
    const claveUrl = `${id}|${e.url}`;
    if (urls.has(claveUrl)) continue;
    urls.add(claveUrl);
    const g = grupos.get(id);
    if (g) {
      g.n++;
      if (e.fecha > g.fecha) Object.assign(g, { fecha: e.fecha, url: e.url, titulo: e.titulo ?? g.titulo, codigo: e.codigo });
      continue;
    }
    grupos.set(id, { ...e, id, n: 1, conflicto: c?.id ?? null });
  }
  return [...grupos.values()];
}

/** Une la ventana publicada con los grupos nuevos (sumando recuentos) y recorta a `hours`. */
export function mergeWindow(prev: Evento[], next: Evento[], now: Date, hours = 72): Evento[] {
  const limite = now.getTime() - hours * 3600_000;
  const porId = new Map<string, Evento>();
  for (const e of [...prev, ...next]) {
    if (typeof e?.cat !== "string" || typeof e.n !== "number") continue;
    const g = porId.get(e.id);
    if (!g) porId.set(e.id, { ...e });
    else if (e.codigo === "prensa") {
      // Una noticia de prensa es siempre un solo evento: vuelve a salir en cada lectura del canal.
      if (e.fecha > g.fecha) Object.assign(g, e);
    } else {
      const n = g.n + e.n;
      if (e.fecha > g.fecha) Object.assign(g, e);
      g.n = n;
    }
  }
  return [...porId.values()]
    .filter((e) => Date.parse(e.fecha) >= limite)
    .sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha));
}

/**
 * Revisa eventos ya publicados con las reglas actuales (los de antes de cambiarlas): fuera los de artículos
 * viejos, los que el titular no confirma y los sucesos locales sin contexto; y el conflicto, el que toque ahora.
 */
export function depurar(evs: Evento[], conflicts: Conflicto[]): Evento[] {
  const conflictoDe = buscadorDeConflicto(conflicts);
  const out: Evento[] = [];
  for (const e of evs) {
    if (typeof e?.cat !== "string") continue;
    // Las de prensa ya se clasificaron con su propio criterio al crearlas.
    if (e.codigo === "prensa") {
      out.push(e);
      continue;
    }
    const enUrl = e.url ? fechaEnUrl(e.url) : null;
    if (enUrl && Date.parse(e.fecha) - enUrl.getTime() > ANTIGUEDAD_MAX) continue;
    // «politica» no la da GDELT: es un bombardeo ya reclasificado por segunPais, que el titular no confirmaría.
    const clase = e.cat === "politica" ? e.cat : clasificar(e.cat, e.titulo);
    if (!clase) continue;
    const cat = segunPais(clase, e.pais);
    const c = conflictoDe(e.lat, e.lon, e.pais);
    if (!aceptable(cat, e.titulo, c)) continue;
    out.push({ ...e, cat, conflicto: c?.id ?? null, id: e.id.replace(`,${e.cat},`, `,${cat},`) });
  }
  return out;
}
