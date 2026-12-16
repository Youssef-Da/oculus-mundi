import type { Conflicto, Evento } from "../types";
import { el } from "./dom";

const ORDEN = { alta: 0, media: 1, baja: 2 } as const;
const ETIQUETA = { alta: "Intensidad alta", media: "Intensidad media", baja: "Intensidad baja" } as const;

export function ordenarConflictos(cs: Conflicto[]): Conflicto[] {
  return [...cs].sort((a, b) => ORDEN[a.intensidad] - ORDEN[b.intensidad] || a.nombre.localeCompare(b.nombre, "es"));
}

export function renderList(
  ol: HTMLOListElement,
  conflictos: Conflicto[],
  eventos: Evento[],
  onSelect: (id: string) => void,
): void {
  const recuento = new Map<string, number>();
  for (const e of eventos) if (e.conflicto) recuento.set(e.conflicto, (recuento.get(e.conflicto) ?? 0) + e.n);
  ol.replaceChildren(
    ...conflictos.map((c) => {
      const li = el("li");
      const b = el("button", `conflicto intensidad-${c.intensidad}`);
      b.type = "button";
      b.dataset.id = c.id;
      const marca = el("span", "conflicto-marca");
      marca.title = ETIQUETA[c.intensidad];
      const nombre = el("span", "conflicto-nombre", c.nombre);
      const n = recuento.get(c.id) ?? 0;
      const dato = el("span", "conflicto-dato", n ? `${n} eventos en 48 h` : ETIQUETA[c.intensidad]);
      b.append(marca, nombre, dato);
      b.addEventListener("click", () => onSelect(c.id));
      li.append(b);
      return li;
    }),
  );
}

export function marcarActivo(ol: HTMLOListElement, id: string | null): void {
  for (const b of ol.querySelectorAll<HTMLButtonElement>("button.conflicto")) {
    const activo = b.dataset.id === id;
    b.classList.toggle("activo", activo);
    if (activo) b.setAttribute("aria-current", "true");
    else b.removeAttribute("aria-current");
  }
}
