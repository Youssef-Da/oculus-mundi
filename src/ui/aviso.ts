import { el } from "./dom";

let temporizador = 0;

/** Mensaje breve al pie, que también leen los lectores de pantalla. */
export function avisar(nodo: HTMLElement, texto: string, ms = 4000): void {
  nodo.textContent = texto;
  nodo.classList.add("visible");
  clearTimeout(temporizador);
  temporizador = window.setTimeout(() => nodo.classList.remove("visible"), ms);
}

/** Comparte la dirección actual: el menú del sistema en el móvil, el portapapeles en el resto. */
export async function compartir(titulo: string, url: string, tactil: boolean): Promise<"copiado" | "compartido" | "fallo"> {
  if (tactil && navigator.share) {
    try {
      await navigator.share({ title: titulo, url });
    } catch {
      /* cancelado por el usuario */
    }
    return "compartido";
  }
  try {
    await navigator.clipboard.writeText(url);
    return "copiado";
  } catch {
    return "fallo";
  }
}

/** Botones de la cabecera del panel: copiar su enlace y cerrarlo. */
export function accionesPanel(onEnlace: () => void, onClose: () => void): HTMLElement {
  const caja = el("div", "panel-acciones");
  const copiar = el("button", "panel-cerrar", "Copiar enlace");
  copiar.type = "button";
  copiar.dataset.foco = "enlace";
  copiar.addEventListener("click", onEnlace);
  const cerrar = el("button", "panel-cerrar", "Cerrar");
  cerrar.type = "button";
  cerrar.dataset.foco = "cerrar";
  cerrar.addEventListener("click", onClose);
  caja.append(copiar, cerrar);
  return caja;
}
