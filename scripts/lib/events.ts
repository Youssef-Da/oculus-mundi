import type { Categoria, Conflicto, Evento } from "../../src/types";
import { fipsAIso } from "./paises";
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
  return null;
}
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
    const cat = categoriaDe(c[26]);
    if (!cat) continue;
    if (c[56] === "" || c[57] === "") continue;
    const lat = Number(c[56]);
    const lon = Number(c[57]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !/^\d{14}$/.test(c[59])) continue;
    if ((bloqueados.length && dominioEn(c[60], bloqueados)) || esDeportes(c[60])) continue;
    out.push({
      id: c[0],
      fecha: marcaADate(c[59]).toISOString(),
      lat,
      lon,
      cat,
      codigo: c[26],
      pais: fipsAIso(c[53]),
      lugar: c[52],
      titulo: tituloDesdeUrl(c[60]),
      url: c[60],
    });
  }
  return out;
}

const area = (c: Conflicto) => (c.encuadre[2] - c.encuadre[0]) * (c.encuadre[3] - c.encuadre[1]);

/** Une los eventos del mismo lugar, categoría y día; varios eventos de la misma noticia cuentan una vez. */
export function agrupar(crudos: EventoCrudo[], conflicts: Conflicto[]): Evento[] {
  const ordenados = [...conflicts].sort((a, b) => area(a) - area(b));
  const urls = new Set<string>();
  const grupos = new Map<string, Evento>();
  for (const e of crudos) {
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
    const c = ordenados.find(({ encuadre: [o, s, este, n] }) => e.lon >= o && e.lon <= este && e.lat >= s && e.lat <= n);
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
    else {
      const n = g.n + e.n;
      if (e.fecha > g.fecha) Object.assign(g, e);
      g.n = n;
    }
  }
  return [...porId.values()]
    .filter((e) => Date.parse(e.fecha) >= limite)
    .sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha));
}
