import type { Conflicto } from "../types";
import { el } from "./dom";
import { svgUI } from "./iconos";

const NOMBRES_REGION: Record<Conflicto["region"], string> = {
  mediterraneo: "Mediterráneo y Oriente Medio",
  europa: "Europa",
  africa: "África",
  asia: "Asia",
  america: "América",
};

export const HORAS = [
  { horas: 24, etiqueta: "24 h" },
  { horas: 48, etiqueta: "48 h" },
  { horas: 72, etiqueta: "3 días" },
];

/** Botones rápidos de conflictos y desplegable con todos, agrupados por región. */
export function renderChips(
  nodo: HTMLElement,
  menu: HTMLElement,
  conflictos: Conflicto[],
  visibles: number,
  onSelect: (id: string) => void,
): void {
  const botones = conflictos.slice(0, visibles).map((c) => {
    const b = el("button", "chip", c.nombre);
    b.type = "button";
    b.dataset.id = c.id;
    b.addEventListener("click", () => onSelect(c.id));
    return b;
  });
  const mas = el("button", "chip chip-mas");
  mas.type = "button";
  mas.setAttribute("aria-expanded", "false");
  mas.setAttribute("aria-controls", menu.id);
  mas.append(el("span", "", "Todos"), svgUI("flecha"));
  mas.addEventListener("click", (e) => {
    e.stopPropagation();
    const abrir = menu.hidden;
    menu.hidden = !abrir;
    mas.setAttribute("aria-expanded", String(abrir));
  });
  nodo.replaceChildren(...botones, mas);

  const grupos = new Map<string, Conflicto[]>();
  for (const c of conflictos) grupos.set(c.region, [...(grupos.get(c.region) ?? []), c]);
  menu.replaceChildren(
    ...[...grupos].map(([region, cs]) => {
      const g = el("div", "menu-grupo");
      g.append(el("p", "menu-titulo", NOMBRES_REGION[region as Conflicto["region"]]));
      for (const c of cs) {
        const b = el("button", `menu-item intensidad-${c.intensidad}`);
        b.type = "button";
        b.dataset.id = c.id;
        b.append(el("span", "menu-punto"), el("span", "", c.nombre), c.tipo === "crimen" ? el("span", "menu-etiqueta", "crimen organizado") : "");
        b.addEventListener("click", () => {
          menu.hidden = true;
          mas.setAttribute("aria-expanded", "false");
          onSelect(c.id);
        });
        g.append(b);
      }
      return g;
    }),
  );
  document.addEventListener("click", (e) => {
    if (!menu.hidden && !menu.contains(e.target as Node)) {
      menu.hidden = true;
      mas.setAttribute("aria-expanded", "false");
    }
  });
}

export function marcarChip(nodo: HTMLElement, menu: HTMLElement, id: string | null): void {
  for (const b of [...nodo.querySelectorAll<HTMLElement>("[data-id]"), ...menu.querySelectorAll<HTMLElement>("[data-id]")]) {
    b.classList.toggle("activo", b.dataset.id === id);
    if (b.dataset.id === id) b.setAttribute("aria-current", "true");
    else b.removeAttribute("aria-current");
  }
}

/** Selector de ventana de tiempo. */
export function renderTiempo(nodo: HTMLElement, inicial: number, onChange: (horas: number) => void): void {
  const botones = HORAS.map(({ horas, etiqueta }) => {
    const b = el("button", "tiempo-opcion", etiqueta);
    b.type = "button";
    b.setAttribute("aria-pressed", String(horas === inicial));
    b.addEventListener("click", () => {
      for (const x of botones) x.setAttribute("aria-pressed", String(x === b));
      onChange(horas);
    });
    return b;
  });
  nodo.replaceChildren(...botones);
}
