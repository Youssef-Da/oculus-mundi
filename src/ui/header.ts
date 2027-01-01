import { timeAgo } from "../lib/time";
import type { Meta } from "../types";

/** GDELT publica cada 15 min: más de 3 h entre su último fichero y nuestra actualización es que no respondía. */
const GDELT_CAIDO_MS = 3 * 3600_000;
/**
 * La actualización está programada dos veces por hora, pero GitHub la retrasa: del 17 al 22 de diciembre de 2026 pasaron entre 3 y
 * 10 horas entre una y otra. Hasta medio día es normal; más, no.
 */
const ATRASO_MS = 12 * 3600_000;
const nf = new Intl.NumberFormat("es-ES");

export function renderHeader(nodo: HTMLElement, totalConflictos: number, meta: Meta | null, now: Date, conRed = true): void {
  const zonas = `${totalConflictos} zonas vigiladas`;
  const poner = (texto: string, aviso: boolean) => {
    if (nodo.textContent !== texto) nodo.textContent = texto;
    nodo.classList.toggle("estado-aviso", aviso);
  };
  if (!conRed) return poner(meta ? `Sin conexión. Se muestran los datos de ${timeAgo(meta.actualizado, now)}.` : "Sin conexión. Los eventos y noticias no están disponibles.", true);
  if (!meta) return poner(`${zonas}. Los eventos y noticias aún no están disponibles.`, true);
  const actualizado = Date.parse(meta.actualizado);
  const hasta = meta.eventos_hasta ?? meta.actualizado;
  if (now.getTime() - actualizado > ATRASO_MS) return poner(`${zonas}. Los datos automáticos son de ${timeAgo(meta.actualizado, now)}: la actualización va con retraso.`, true);
  if (actualizado - Date.parse(hasta) > GDELT_CAIDO_MS) return poner(`${zonas}. GDELT no está respondiendo: los eventos son datos de ${timeAgo(hasta, now)}.`, true);
  poner(`${zonas}, ${nf.format(meta.eventos_24h)} eventos en las últimas 24 h. Actualizado ${timeAgo(meta.actualizado, now)}.`, false);
}
