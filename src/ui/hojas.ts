import { CATEGORIAS, etiquetaDe } from "../lib/categorias";
import { buscar, lugarDe, textoEvento } from "../lib/filtros";
import { timeAgo } from "../lib/time";
import { urlBandera } from "../marcadores";
import type { Categoria, Conflicto, Evento, PaisIndice } from "../types";
import { el, enlace } from "./dom";
import { svgIcono } from "./iconos";

/** <img> de la bandera de un país (vacío si no hay). */
export function bandera(pais: string | null, clase = "bandera"): HTMLElement {
  const img = el("img", clase);
  img.alt = "";
  img.width = 20;
  img.height = 15;
  // La mayoría están en una hoja cerrada o fuera de la cinta: solo se descargan las que se ven.
  img.loading = "lazy";
  const url = pais ? urlBandera(pais) : null;
  if (url) img.src = url;
  else img.classList.add("bandera-vacia");
  return img;
}

const SIN_EVENTOS = "No se han podido cargar los eventos. Se volverá a intentar en unos minutos.";

const hora = (iso: string) => new Date(iso).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });

/** Lista de alertas de la campana; null si no se han podido cargar los eventos. */
export function renderAlertas(nodo: HTMLElement, alertas: Evento[] | null, now: Date, onSelect: (e: Evento) => void): void {
  if (!alertas) {
    nodo.replaceChildren(el("p", "sin-datos", SIN_EVENTOS));
    return;
  }
  if (!alertas.length) {
    nodo.replaceChildren(el("p", "sin-datos", "Sin alertas graves en las últimas 24 horas."));
    return;
  }
  const ol = el("ol", "alertas-lista");
  for (const e of alertas) {
    const b = el("button", `alerta cat-${e.cat}`);
    b.type = "button";
    const cab = el("span", "alerta-cab");
    cab.append(bandera(e.pais), svgIcono(e.cat, "icono alerta-icono"), el("span", "alerta-cat", etiquetaDe(e.cat)), el("time", "alerta-hora", timeAgo(e.fecha, now)));
    b.append(cab, el("span", "alerta-texto", textoEvento(e)), el("span", "alerta-lugar", lugarDe(e) + (e.n > 1 ? `, ${e.n} eventos` : "")));
    b.addEventListener("click", () => onSelect(e));
    const li = el("li");
    li.append(b);
    ol.append(li);
  }
  nodo.replaceChildren(ol);
}

/** Casillas de las categorías de evento, con el número de eventos de cada una. */
export function renderFiltros(
  nodo: HTMLElement,
  activas: Set<Categoria>,
  recuento: Map<Categoria, number>,
  onChange: (activas: Set<Categoria>) => void,
): void {
  // Cada cambio repinta la lista con los recuentos nuevos: el foco del teclado vuelve a donde estaba.
  const foco = nodo.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.foco : undefined;
  const ul = el("ul", "filtros-lista");
  for (const c of CATEGORIAS) {
    const li = el("li");
    const label = el("label", "filtro");
    const caja = el("input");
    caja.type = "checkbox";
    caja.dataset.foco = c.id;
    caja.checked = activas.has(c.id);
    caja.addEventListener("change", () => {
      const nuevas = new Set(activas);
      if (caja.checked) nuevas.add(c.id);
      else nuevas.delete(c.id);
      onChange(nuevas);
    });
    label.append(caja, svgIcono(c.id, "icono filtro-icono"), el("span", "filtro-nombre", c.etiqueta), el("span", "filtro-n", String(recuento.get(c.id) ?? 0)));
    li.append(label);
    ul.append(li);
  }
  const todos = el("button", "boton-texto", "Mostrar todos");
  todos.type = "button";
  todos.dataset.foco = "todos";
  todos.addEventListener("click", () => onChange(new Set(CATEGORIAS.map((c) => c.id))));
  const solo = el("button", "boton-texto", "Solo violencia armada");
  solo.type = "button";
  solo.dataset.foco = "solo";
  solo.addEventListener("click", () => onChange(new Set<Categoria>(["masacre", "aereo", "explosion", "combate", "ataque"])));
  const acciones = el("div", "filtros-acciones");
  acciones.append(todos, solo);
  nodo.replaceChildren(ul, acciones);
  if (foco) nodo.querySelector<HTMLElement>(`[data-foco="${foco}"]`)?.focus();
}

/** Buscador de conflictos y lugares. */
export function activarBuscador(
  input: HTMLInputElement,
  lista: HTMLElement,
  datos: () => { conflictos: Conflicto[]; eventos: Evento[]; paises?: PaisIndice[] },
  onConflicto: (id: string) => void,
  onLugar: (lon: number, lat: number) => void,
  onPais: (iso: string) => void = () => {},
): void {
  input.addEventListener("input", () => {
    if (input.value.trim().length < 2) {
      lista.replaceChildren();
      return;
    }
    const { conflictos, eventos, paises } = datos();
    const r = buscar(input.value, conflictos, eventos, 8, paises ?? []);
    if (!r.length) {
      lista.replaceChildren(el("li", "sin-datos", "Ningún país, conflicto ni lugar con eventos coincide."));
      return;
    }
    lista.replaceChildren(
      ...r.map((x) => {
        const b = el("button", `resultado resultado-${x.tipo}`);
        b.type = "button";
        b.append(el("span", "resultado-tipo", x.tipo === "conflicto" ? "Conflicto" : x.tipo === "pais" ? "País" : "Lugar"), el("span", "", x.etiqueta));
        b.addEventListener("click", () => (x.tipo === "conflicto" ? onConflicto(x.id) : x.tipo === "pais" ? onPais(x.id) : onLugar(x.lon, x.lat)));
        const li = el("li");
        li.append(b);
        return li;
      }),
    );
  });
  // Con el teclado: Intro abre el primero; las flechas recorren la lista.
  const botones = () => [...lista.querySelectorAll<HTMLButtonElement>("button")];
  input.addEventListener("keydown", (e) => {
    const bs = botones();
    if (!bs.length || (e.key !== "Enter" && e.key !== "ArrowDown")) return;
    e.preventDefault();
    if (e.key === "Enter") bs[0].click();
    else bs[0].focus();
  });
  lista.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const bs = botones();
    const i = bs.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    e.preventDefault();
    if (e.key === "ArrowUp" && i === 0) input.focus();
    else bs[Math.min(bs.length - 1, i + (e.key === "ArrowDown" ? 1 : -1))].focus();
  });
}

/** Ficha de un evento (contenido del globo emergente del mapa). */
export function fichaEvento(e: Evento, now: Date, conflicto: Conflicto | null, onConflicto: (id: string) => void): HTMLElement {
  const f = el("div", `ficha cat-${e.cat}`);
  const cab = el("div", "ficha-cab");
  cab.append(bandera(e.pais, "bandera ficha-bandera"), svgIcono(e.cat, "icono ficha-icono"), el("span", "ficha-cat", etiquetaDe(e.cat)));
  const prensa = e.codigo === "prensa";
  const meta = el(
    "p",
    "ficha-meta",
    `${timeAgo(e.fecha, now)}, ${hora(e.fecha)}` + (prensa ? ". Noticia de prensa" : e.n > 1 ? `. ${e.n} eventos aquí ese día` : ""),
  );
  f.append(cab, el("p", "ficha-texto", textoEvento(e)), el("p", "ficha-lugar", lugarDe(e) || "Lugar sin nombre"), meta);
  let medio = "";
  try {
    medio = new URL(e.url).hostname.replace(/^www\./, "");
  } catch {
    /* sin medio */
  }
  if (medio) f.append(enlace(e.url, `Leer en ${medio}`, "ficha-enlace"));
  if (conflicto) {
    const b = el("button", "boton-texto ficha-conflicto", `Ver ${conflicto.nombre}`);
    b.type = "button";
    b.addEventListener("click", () => onConflicto(conflicto.id));
    f.append(b);
  }
  return f;
}

/** Ficha de un lugar con varios grupos de eventos: una lista para elegir cuál abrir. */
export function fichaPunto(evs: Evento[], now: Date, onSelect: (e: Evento) => void): HTMLElement {
  const noticias = evs.filter((e) => e.codigo === "prensa").length;
  const total = evs.reduce((t, e) => t + (e.codigo === "prensa" ? 0 : e.n), 0);
  const partes = [total ? `${total} ${total === 1 ? "evento" : "eventos"}` : "", noticias ? `${noticias} ${noticias === 1 ? "noticia" : "noticias"}` : ""];
  const f = el("div", "ficha ficha-punto");
  f.append(el("p", "ficha-texto", `${partes.filter(Boolean).join(" y ")} en este lugar`), el("p", "ficha-lugar", (evs[0] && lugarDe(evs[0])) || "Lugar sin nombre"));
  const lista = el("ul", "ficha-lista");
  for (const e of evs) {
    const b = el("button", `ficha-item cat-${e.cat}`);
    b.type = "button";
    b.append(
      svgIcono(e.cat, "icono"),
      el("span", "ficha-item-cat", etiquetaDe(e.cat) + (e.n > 1 ? ` (${e.n})` : "")),
      el("span", "ficha-item-texto", textoEvento(e)),
      el("time", "ficha-item-hora", timeAgo(e.fecha, now)),
    );
    b.addEventListener("click", () => onSelect(e));
    const li = el("li");
    li.append(b);
    lista.append(li);
  }
  f.append(lista);
  return f;
}

/** Cinta "en directo" con los últimos eventos. */
export function renderCinta(nodo: HTMLElement, evs: Evento[] | null, onSelect: (e: Evento) => void): void {
  if (!evs) {
    nodo.replaceChildren(el("span", "cinta-vacia", SIN_EVENTOS));
    return;
  }
  const items = evs.slice(0, 30).map((e) => {
    const b = el("button", `cinta-item cat-${e.cat}`);
    b.type = "button";
    b.append(
      bandera(e.pais),
      el("span", "cinta-pais", (e.pais ?? "").toUpperCase()),
      el("time", "cinta-hora", hora(e.fecha)),
      svgIcono(e.cat, "icono cinta-icono"),
      el("span", "cinta-texto", textoEvento(e)),
      el("span", "cinta-lugar", e.lugar.split(",")[0]),
    );
    b.addEventListener("click", () => onSelect(e));
    return b;
  });
  if (!items.length) {
    nodo.replaceChildren(el("span", "cinta-vacia", "Sin eventos en esta ventana de tiempo."));
    return;
  }
  // Dos copias para que el desplazamiento sea continuo; la segunda no la leen los lectores de pantalla.
  const pista = el("div", "cinta-pista");
  const copia = el("div", "cinta-copia");
  copia.setAttribute("aria-hidden", "true");
  copia.append(...items.map((b) => {
    const c = b.cloneNode(true) as HTMLElement;
    c.tabIndex = -1;
    c.addEventListener("click", () => b.click());
    return c;
  }));
  const original = el("div", "cinta-copia");
  original.append(...items);
  pista.append(original, copia);
  pista.style.setProperty("--duracion", `${Math.max(60, items.length * 7)}s`);
  nodo.replaceChildren(pista);
}
