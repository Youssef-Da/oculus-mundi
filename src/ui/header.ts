import { timeAgo } from "../lib/time";
import type { Meta } from "../types";

const ANTIGUO_MS = 3 * 3600_000;
const nf = new Intl.NumberFormat("es-ES");

export function renderHeader(nodo: HTMLElement, totalConflictos: number, meta: Meta | null, now: Date): void {
  nodo.classList.remove("estado-aviso");
  if (!meta) {
    nodo.textContent = `${totalConflictos} conflictos activos. Los eventos y noticias aún no están disponibles.`;
    return;
  }
  const edad = now.getTime() - Date.parse(meta.actualizado);
  let texto =
    `${totalConflictos} conflictos activos, ${nf.format(meta.eventos_24h)} eventos violentos en las últimas 24 h. ` +
    `Actualizado ${timeAgo(meta.actualizado, now)}.`;
  const eventosHasta = meta.eventos_hasta ?? meta.actualizado;
  if (edad <= ANTIGUO_MS && now.getTime() - Date.parse(eventosHasta) > ANTIGUO_MS) {
    texto = `${totalConflictos} conflictos activos. GDELT no está respondiendo: los eventos y noticias son datos de ${timeAgo(eventosHasta, now)}.`;
    nodo.classList.add("estado-aviso");
  }
  if (edad > ANTIGUO_MS) {
    texto = `${totalConflictos} conflictos activos. Los datos automáticos son de ${timeAgo(meta.actualizado, now)}: la actualización horaria no se está ejecutando.`;
    nodo.classList.add("estado-aviso");
  }
  nodo.textContent = texto;
}
