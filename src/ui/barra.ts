import type { Conflicto } from "../types";
import { el } from "./dom";
import { svgUI } from "./iconos";

const NOMBRES_REGION: Record<Conflicto["region"] | "crimen", string> = {
  mediterraneo: "Mediterráneo y Oriente Medio",
  europa: "Europa",
  africa: "África",
  asia: "Asia",
  america: "América",
  crimen: "Crimen organizado",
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
  // Las guerras por región y el crimen organizado aparte, al final y por orden alfabético.
  const guerras = conflictos.filter((c) => c.tipo !== "crimen");
  const crimen = conflictos.filter((c) => c.tipo === "crimen").sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  for (const c of guerras) grupos.set(c.region, [...(grupos.get(c.region) ?? []), c]);
  if (crimen.length) grupos.set("crimen", crimen);
  menu.replaceChildren(
    ...[...grupos].map(([region, cs]) => {
      const g = el("div", "menu-grupo");
      g.append(el("p", "menu-titulo", NOMBRES_REGION[region as keyof typeof NOMBRES_REGION]));
      for (const c of cs) {
        const b = el("button", `menu-item intensidad-${c.intensidad}`);
        b.type = "button";
        b.dataset.id = c.id;
        b.append(el("span", "menu-punto"), el("span", "menu-nombre", c.nombre), el("span", "menu-n"));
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
    if (!menu.hidden && !menu.contains(e.target as Node)) cerrarMenu(nodo, menu, false);
  });
}

/** Cierra el desplegable de conflictos; con el teclado, el foco vuelve a su botón. */
export function cerrarMenu(nodo: HTMLElement, menu: HTMLElement, foco: boolean): void {
  menu.hidden = true;
  const mas = nodo.querySelector<HTMLElement>(".chip-mas");
  mas?.setAttribute("aria-expanded", "false");
  if (foco) mas?.focus();
}

/** Actividad de cada conflicto en la ventana de tiempo elegida, al lado de su nombre en el desplegable. */
export function marcarActividad(menu: HTMLElement, porConflicto: Map<string, number>, ventana: string): void {
  for (const b of menu.querySelectorAll<HTMLElement>("[data-id]")) {
    const n = porConflicto.get(b.dataset.id!) ?? 0;
    const texto = n ? `${n} ${n === 1 ? "evento" : "eventos"} en ${ventana}` : "";
    const nodo = b.querySelector<HTMLElement>(".menu-n")!;
    nodo.textContent = n ? String(n) : "";
    b.title = texto;
    if (texto) nodo.setAttribute("aria-label", texto);
    else nodo.removeAttribute("aria-label");
  }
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
