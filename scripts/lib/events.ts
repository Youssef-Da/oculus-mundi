import type { Conflicto, Evento } from "../../src/types";

const RAICES_VIOLENCIA = new Set(["18", "19", "20"]);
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

export function parseEventsCsv(text: string): Omit<Evento, "conflicto">[] {
  const out: Omit<Evento, "conflicto">[] = [];
  for (const linea of text.split("\n")) {
    const c = linea.replace(/\r$/, "").split("\t");
    if (c.length < COLUMNAS) continue;
    if (!RAICES_VIOLENCIA.has(c[28])) continue;
    if (c[56] === "" || c[57] === "") continue;
    const lat = Number(c[56]);
    const lon = Number(c[57]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !/^\d{14}$/.test(c[59])) continue;
    out.push({
      id: c[0],
      fecha: marcaADate(c[59]).toISOString(),
      lat,
      lon,
      codigo: c[26],
      lugar: c[52],
      actores: [c[6], c[16]].filter(Boolean).join(" — "),
      url: c[60],
    });
  }
  return out;
}

const area = (c: Conflicto) => (c.encuadre[2] - c.encuadre[0]) * (c.encuadre[3] - c.encuadre[1]);

export function assignConflicts(evs: Omit<Evento, "conflicto">[], conflicts: Conflicto[]): Evento[] {
  const ordenados = [...conflicts].sort((a, b) => area(a) - area(b));
  const out: Evento[] = [];
  for (const e of evs) {
    const c = ordenados.find(
      ({ encuadre: [o, s, este, n] }) => e.lon >= o && e.lon <= este && e.lat >= s && e.lat <= n,
    );
    if (c) out.push({ ...e, conflicto: c.id });
  }
  return out;
}

export function mergeWindow(prev: Evento[], next: Evento[], now: Date, hours = 48): Evento[] {
  const limite = now.getTime() - hours * 3600_000;
  const porId = new Map<string, Evento>();
  for (const e of [...prev, ...next]) porId.set(e.id, e);
  return [...porId.values()]
    .filter((e) => Date.parse(e.fecha) >= limite)
    .sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha));
}
