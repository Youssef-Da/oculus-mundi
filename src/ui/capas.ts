import { CAPAS, COLOR_AVISO, COLOR_CABLE, COLOR_ESTRECHO, COLOR_INCIDENTE, COLOR_MARITIMA, type Ficha, leyendaRecurso, mayores, SANCIONES, type Seccion } from "../lib/capas";
import { decimal } from "../lib/numero";
import { formatDate, timeAgo } from "../lib/time";
import type { Aire, CapaId, Recurso } from "../types";
import { accionesPanel } from "./aviso";
import { el, enlace } from "./dom";
import { TIPOS_REGION } from "./pais";

export interface EstadoCapas {
  activas: ReadonlySet<CapaId>;
  recurso: string;
  conSucesos: boolean;
  /** Por capa: aún descargándose o sin poder descargarse. */
  cargando: ReadonlySet<CapaId>;
  fallo: ReadonlySet<CapaId>;
  recursos: Recurso[] | null;
  aire: Aire | null;
  /** Barcos del Báltico; null si no responden. */
  barcos: number | null;
  now: Date;
  nombrePais: (iso: string) => string;
  onCapa: (id: CapaId) => void;
  onRecurso: (id: string) => void;
  onSucesos: (ver: boolean) => void;
}

type Muestra = "relleno" | "linea" | "trazos" | "punto" | "aro";
function leyenda(xs: { color: string; texto: string; forma?: Muestra }[]): HTMLElement {
  const ul = el("ul", "leyenda");
  for (const x of xs) {
    const li = el("li");
    const m = el("span", `leyenda-muestra muestra-${x.forma ?? "relleno"}`);
    m.style.setProperty("--color", x.color);
    li.append(m, document.createTextNode(x.texto));
    ul.append(li);
  }
  return ul;
}

function detalle(id: CapaId, e: EstadoCapas): HTMLElement[] {
  if (id === "cables") {
    return [
      leyenda([
        { color: COLOR_CABLE, texto: "Cable, trazado real", forma: "linea" },
        { color: COLOR_CABLE, texto: "Cable, recorrido esquemático", forma: "trazos" },
        { color: COLOR_ESTRECHO, texto: "Paso estratégico", forma: "aro" },
        { color: COLOR_INCIDENTE, texto: "Incidente en cables", forma: "punto" },
      ]),
      el("p", "capa-nota", "No están todos los cables del mundo: faltan sobre todo en el Pacífico y en Asia."),
    ];
  }
  if (id === "fronteras") {
    const usados = new Set(["ocupada", "controlada", "de-facto", "disputada"]);
    return [
      leyenda([
        ...TIPOS_REGION.filter((t) => usados.has(t.id)).map((t) => ({ color: t.color, texto: t.nombre })),
        { color: COLOR_MARITIMA, texto: "Islas y aguas en disputa", forma: "punto" as const },
      ]),
    ];
  }
  if (id === "sanciones") {
    return [
      leyenda(SANCIONES.map((s) => ({ color: s.color, texto: s.nombre }))),
      el("p", "capa-nota", "Solo cuentan las de la ONU, la UE y Estados Unidos. Los embargos de un solo país, como el de armas de España a Israel, no se pintan."),
    ];
  }
  if (id === "trafico") {
    const nodos: HTMLElement[] = [
      leyenda([
        { color: COLOR_AVISO, texto: "Aviso de EASA a las aerolíneas" },
        { color: "#ffffff", texto: "Avión militar", forma: "punto" },
        { color: "#ffffff", texto: "Aviones en la zona, de todo tipo", forma: "aro" },
        { color: COLOR_ESTRECHO, texto: "Petrolero (Báltico)", forma: "punto" },
        { color: COLOR_CABLE, texto: "Carguero (Báltico)", forma: "punto" },
      ]),
    ];
    if (e.aire) nodos.push(el("p", "capa-nota", e.aire.hora ? `${e.aire.militares.length} aviones militares, ${timeAgo(e.aire.hora, e.now)}: es una foto fija.` : "Los aviones no están disponibles en esta actualización."));
    if (e.aire?.avisos_leidos) nodos.push(el("p", "capa-nota", `Avisos de EASA leídos el ${formatDate(e.aire.avisos_leidos)}.`));
    nodos.push(el("p", "capa-nota", e.barcos === null ? "Los barcos del Báltico no responden ahora." : `${e.barcos} barcos en marcha en el Báltico, en directo. Acérquese para verlos.`));
    return nodos;
  }
  const r = e.recursos?.find((x) => x.id === e.recurso);
  if (!e.recursos || !r) return [];
  const caja = el("label", "capa-selector");
  const sel = el("select");
  sel.dataset.foco = "recurso";
  for (const [grupo, clase] of [["Producción mundial", true], ["Dependencias", false]] as const) {
    const g = el("optgroup");
    g.label = grupo;
    for (const x of e.recursos.filter((y) => (y.clase === "produccion") === clase)) {
      const o = el("option", "", x.nombre);
      o.value = x.id;
      o.selected = x.id === e.recurso;
      g.append(o);
    }
    sel.append(g);
  }
  sel.addEventListener("change", () => e.onRecurso(sel.value));
  caja.append(el("span", "visualmente-oculto", "Recurso o indicador"), sel);
  const nodos = [caja, el("p", "capa-nota", r.uso), leyenda(leyendaRecurso(r.clase).map((x) => ({ ...x })))];
  if (r.clase === "produccion") {
    const tres = mayores(r, 3);
    nodos.push(el("p", "capa-dato", `${tres.map(([iso, v]) => `${e.nombrePais(iso)}, ${decimal(v)} %`).join("; ")}.`));
  }
  const f = el("p", "capa-nota", `Datos de ${r.anio}. Fuente: `);
  f.append(enlace(r.fuente.url, r.fuente.titulo), document.createTextNode("."));
  nodos.push(f);
  return nodos;
}

/** Hoja «Capas»: un interruptor por capa y, debajo de las encendidas, su leyenda. */
export function renderCapas(nodo: HTMLElement, e: EstadoCapas): void {
  const foco = nodo.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.foco : undefined;
  const altura = nodo.scrollTop;
  const ul = el("ul", "capas-lista");
  for (const c of CAPAS) {
    const activa = e.activas.has(c.id);
    const li = el("li", activa ? "capa capa-activa" : "capa");
    const label = el("label", "capa-cab");
    const caja = el("input", "capa-interruptor");
    caja.type = "checkbox";
    caja.setAttribute("role", "switch");
    caja.checked = activa;
    caja.dataset.foco = c.id;
    caja.addEventListener("change", () => e.onCapa(c.id));
    const textos = el("span", "capa-textos");
    textos.append(el("span", "capa-nombre", c.nombre), el("span", "capa-detalle", c.detalle));
    label.append(textos, caja);
    li.append(label);
    if (activa) {
      const d = el("div", "capa-cuerpo");
      if (e.cargando.has(c.id)) d.append(el("p", "capa-nota", "Cargando…"));
      else if (e.fallo.has(c.id)) d.append(el("p", "capa-nota capa-fallo", "No se han podido cargar los datos. Apague la capa y vuelva a encenderla para reintentarlo."));
      else d.append(...detalle(c.id, e));
      li.append(d);
    }
    ul.append(li);
  }
  const hijos: HTMLElement[] = [ul];
  if (e.activas.size) {
    const label = el("label", "filtro capas-sucesos");
    const caja = el("input");
    caja.type = "checkbox";
    caja.checked = e.conSucesos;
    caja.dataset.foco = "sucesos";
    caja.addEventListener("change", () => e.onSucesos(caja.checked));
    label.append(caja, el("span", "filtro-nombre", "Ver también los sucesos y las zonas de control"));
    hijos.push(label);
  }
  nodo.replaceChildren(...hijos);
  nodo.scrollTop = altura;
  if (foco) nodo.querySelector<HTMLElement>(`[data-foco="${foco}"]`)?.focus();
}

const NS = "http://www.w3.org/2000/svg";
/** Línea de la serie con su referencia a trazos. */
function grafico(s: NonNullable<Seccion["serie"]>): HTMLElement {
  const [ancho, alto, izq, abajo] = [320, 120, 28, 16];
  const max = Math.max(...s.valores, s.base ?? 0) * 1.08;
  const x = (i: number) => izq + (i / (s.valores.length - 1)) * (ancho - izq - 4);
  const y = (v: number) => alto - abajo - (v / max) * (alto - abajo - 6);
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${ancho} ${alto}`);
  svg.setAttribute("class", "capa-grafico");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", `${s.leyenda}. De ${decimal(s.valores[0])} a ${decimal(s.valores.at(-1)!)}.`);
  const nuevo = (tipo: string, attrs: Record<string, string | number>, texto?: string) => {
    const n = document.createElementNS(NS, tipo);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    if (texto) n.textContent = texto;
    svg.append(n);
  };
  nuevo("line", { x1: izq, x2: ancho - 4, y1: y(0), y2: y(0), class: "eje" });
  if (s.base) nuevo("line", { x1: izq, x2: ancho - 4, y1: y(s.base), y2: y(s.base), class: "base" });
  nuevo("path", { d: s.valores.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(""), class: "linea" });
  nuevo("circle", { cx: x(s.valores.length - 1), cy: y(s.valores.at(-1)!), r: 3, class: "marca" });
  if (s.base) nuevo("text", { x: izq - 4, y: y(s.base) + 3, "text-anchor": "end" }, String(Math.round(s.base)));
  nuevo("text", { x: izq - 4, y: y(0) + 3, "text-anchor": "end" }, "0");
  nuevo("text", { x: izq, y: alto - 2 }, s.desde);
  nuevo("text", { x: ancho - 4, y: alto - 2, "text-anchor": "end" }, s.hasta);
  const f = el("figure", "capa-figura");
  f.append(svg, el("figcaption", "capa-nota", s.leyenda));
  return f;
}

function seccion(s: Seccion): HTMLElement {
  const n = el("section", "panel-seccion");
  if (s.titulo) n.append(el("h3", "", s.titulo));
  if (s.filas?.length) {
    const dl = el("dl", "capa-filas");
    for (const [k, v] of s.filas) dl.append(el("dt", "", k), el("dd", "", v));
    n.append(dl);
  }
  if (s.serie && s.serie.valores.length > 1) n.append(grafico(s.serie));
  if (s.barras?.length) {
    const max = Math.max(...s.barras.map((b) => b.valor));
    const ul = el("ul", "capa-barras");
    for (const b of s.barras) {
      const li = el("li");
      const barra = el("span", "capa-barra");
      barra.style.width = `${Math.max(1, (100 * b.valor) / max)}%`;
      const carril = el("span", "capa-carril");
      carril.append(barra);
      li.append(el("span", "capa-barra-nombre", b.etiqueta), carril, el("span", "capa-barra-valor", b.texto));
      ul.append(li);
    }
    n.append(ul);
  }
  if (s.items?.length) {
    const ul = el("ul", "noticias");
    for (const i of s.items) {
      const li = el("li", "noticia");
      li.append(i.url ? enlace(i.url, i.titulo, "noticia-titulo") : el("span", "noticia-titulo", i.titulo));
      if (i.texto) li.append(el("p", "capa-item-texto", i.texto));
      if (i.meta) li.append(el("span", "noticia-meta", i.meta));
      ul.append(li);
    }
    n.append(ul);
  }
  if (s.nota) n.append(el("p", "panel-nota", s.nota));
  if (s.fuentes?.length) {
    const p = el("p", "panel-fecha", s.fuentes.length > 1 ? "Fuentes: " : "Fuente: ");
    s.fuentes.forEach((f, i) => {
      if (i) p.append(document.createTextNode(", "));
      p.append(enlace(f.url, f.titulo));
    });
    if (!s.fuentes.at(-1)!.titulo.endsWith(".")) p.append(document.createTextNode("."));
    n.append(p);
  }
  return n;
}

/** Ficha de un elemento de una capa, en el panel lateral. */
export function renderFicha(panel: HTMLElement, f: Ficha, on: { enlace: () => void; cerrar: () => void; pais: (iso: string) => void }): void {
  const titulo = el("h2", "panel-titulo", f.titulo);
  titulo.id = "panel-titulo";
  const hijos: HTMLElement[] = [accionesPanel(on.enlace, on.cerrar), titulo];
  if (f.sub) hijos.push(el("p", "panel-paises", f.sub));
  if (f.resumen) hijos.push(el("p", "panel-resumen", f.resumen));
  hijos.push(...f.secciones.map(seccion));
  if (f.pais) {
    const { pais } = f;
    const b = el("button", "boton-texto capa-ver-pais", "Abrir la ficha del país");
    b.type = "button";
    b.addEventListener("click", () => on.pais(pais));
    hijos.push(b);
  }
  panel.replaceChildren(...hijos);
  panel.hidden = false;
}
