import { entero } from "../lib/numero";
import { formatDate, timeAgo } from "../lib/time";
import { CATEGORIAS } from "../lib/categorias";
import type { Categoria, Cifras, Conflicto, Detalle, Noticia, Zonas } from "../types";
import { accionesPanel } from "./aviso";
import { el, enlace } from "./dom";
import { svgIcono } from "./iconos";

export interface DatosPanel {
  conflicto: Conflicto;
  /** undefined mientras se cargan. */
  zonas?: Zonas | null;
  /** undefined mientras se cargan; null si no se han podido cargar. */
  noticias?: Noticia[] | null;
  /** Eventos del conflicto en la ventana de tiempo elegida. */
  eventos: number;
  /** Los mismos, por categoría. */
  porCategoria?: Map<Categoria, number>;
  /** Balance de víctimas, si lo hay para este conflicto. */
  cifras?: Cifras[];
  /** Sección del frente, ya montada: se conserva entre repintados. */
  frente?: HTMLElement | null;
  /** "24 h", "48 h" o "3 días". */
  ventana: string;
  now: Date;
  /** Zona por zona (óblasts, gobernaciones), si el conflicto lo tiene. */
  detalle?: Detalle[] | null;
  onZona?: (d: Detalle) => void;
  onEnlace: () => void;
  onClose: () => void;
}

export function renderPanel(panel: HTMLElement, d: DatosPanel): void {
  const { conflicto: c } = d;
  const acciones = accionesPanel(d.onEnlace, d.onClose);

  const titulo = el("h2", "panel-titulo", c.nombre);
  titulo.id = "panel-titulo";
  const paises = el("p", "panel-paises", c.paises.join(", ") + (c.tipo === "crimen" ? ". Crimen organizado" : ""));
  const resumen = el("p", "panel-resumen", c.resumen);

  // Leyenda y zonas
  const zonas = el("section", "panel-seccion");
  zonas.append(el("h3", "", "Quién controla qué"));
  if (d.zonas && d.zonas.features.length) {
    const ley = el("ul", "leyenda");
    const presentes = new Set(d.zonas.features.map((f) => f.properties.faccion));
    for (const f of c.facciones.filter((x) => presentes.has(x.id))) {
      const li = el("li");
      const muestra = el("span", "leyenda-muestra");
      muestra.style.setProperty("--color", f.color);
      li.append(muestra, document.createTextNode(f.nombre));
      ley.append(li);
    }
    if (d.zonas.features.some((f) => f.properties.estado === "disputada")) {
      const li = el("li");
      li.append(el("span", "leyenda-muestra leyenda-disputada"), document.createTextNode("Zona disputada"));
      ley.append(li);
    }
    zonas.append(ley);
  } else if (d.zonas === undefined) {
    zonas.append(el("p", "sin-datos", "Cargando zonas…"));
  } else if (!c.nota_zonas) {
    zonas.append(el("p", "sin-datos", "Sin datos de zonas para este conflicto."));
  }
  if (c.nota_zonas) zonas.append(el("p", "panel-nota-zonas", c.nota_zonas));
  const fecha = el("p", "panel-fecha", `Zonas actualizadas el ${formatDate(c.zonas_actualizadas)}. Fuentes: `);
  c.fuentes_zonas.forEach((f, i) => {
    if (i) fecha.append(document.createTextNode(", "));
    fecha.append(enlace(f.url, f.titulo));
  });
  fecha.append(document.createTextNode("."));
  zonas.append(fecha);

  // Zona por zona
  const porZona = d.detalle?.length ? seccionDetalle(d.detalle, d.onZona) : null;

  // Noticias
  const noticias = el("section", "panel-seccion");
  noticias.append(el("h3", "", "Últimas noticias"));
  noticias.append(el("p", "panel-nota", `${new Intl.NumberFormat("es-ES").format(d.eventos)} eventos registrados en ${d.ventana === "3 días" ? "los últimos 3 días" : `las últimas ${d.ventana}`}. Noticias solo de medios de confianza.`));
  if (d.porCategoria?.size) noticias.append(listaCategorias(d.porCategoria));
  if (d.noticias && d.noticias.length) {
    const ul = el("ul", "noticias");
    for (const n of d.noticias) {
      const li = el("li", "noticia");
      li.lang = n.idioma;
      li.append(enlace(n.url, n.titulo, "noticia-titulo"), el("span", "noticia-meta", `${n.medio}, ${timeAgo(n.fecha, d.now)}${n.idioma === "es" ? "" : ` · ${n.idioma.toUpperCase()}`}`));
      ul.append(li);
    }
    noticias.append(ul);
  } else {
    noticias.append(
      el(
        "p",
        "sin-datos",
        d.noticias === undefined
          ? "Cargando noticias…"
          : d.noticias === null
            ? "No se han podido cargar las noticias. Compruebe la conexión y vuelva a abrir el conflicto."
            : "Sin noticias recientes de medios de confianza para este conflicto.",
      ),
    );
  }

  panel.replaceChildren(...[acciones, titulo, paises, resumen, ...(d.cifras ?? []).map(seccionCifras), d.frente ?? null, zonas, porZona, noticias].filter((x): x is HTMLElement => x !== null));
  panel.hidden = false;
}

/** Qué clase de sucesos son, de lo más grave a lo menos. */
function listaCategorias(n: Map<Categoria, number>): HTMLElement {
  const ul = el("ul", "por-categoria");
  for (const c of CATEGORIAS.filter((x) => n.get(x.id))) {
    const li = el("li");
    li.append(svgIcono(c.id), el("span", "", c.etiqueta), el("b", "", entero(n.get(c.id)!)));
    ul.append(li);
  }
  return ul;
}

/** Balance de víctimas, con la fecha de su último parte y la fuente. */
function seccionCifras(c: Cifras): HTMLElement {
  const s = el("section", "panel-seccion");
  s.append(el("h3", "", c.territorio));
  const dl = el("dl", "cifras");
  for (const f of c.filas) {
    const caja = el("div");
    caja.append(el("dt", "", f.etiqueta), el("dd", "", entero(f.valor)));
    dl.append(caja);
  }
  const pie = el("p", "panel-fecha", `Último parte: ${formatDate(c.hasta)}. Fuente: `);
  pie.append(enlace(c.fuente.url, c.fuente.titulo), document.createTextNode("."));
  s.append(dl, pie);
  return s;
}

/** Lista de zonas del conflicto con su cifra; al pulsar una, el mapa va a ella. */
function seccionDetalle(detalle: Detalle[], onZona?: (d: Detalle) => void): HTMLElement {
  const s = el("section", "panel-seccion");
  s.append(el("h3", "", "Zona por zona"));
  const ul = el("ul", "zonas-lista");
  for (const z of detalle) {
    const li = el("li", "zona-item");
    const cab = el("button", "zona-cab");
    cab.type = "button";
    cab.append(el("span", "zona-nombre", z.nombre), el("span", "zona-cifra", z.cifra));
    cab.addEventListener("click", () => onZona?.(z));
    li.append(cab);
    if (z.texto) li.append(el("p", "zona-texto", z.texto));
    if (z.fuentes.length) {
      const f = el("p", "zona-fuentes");
      z.fuentes.forEach((x, i) => {
        if (i) f.append(document.createTextNode(" · "));
        f.append(enlace(x.url, x.titulo));
      });
      li.append(f);
    }
    if (z.cambios?.length) li.append(listaCambios(z, onZona));
    ul.append(li);
  }
  s.append(ul);
  return s;
}

const FECHA_CORTA = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", timeZone: "UTC" });

/** Partes del frente: los que tienen lugar llevan al mapa; todos enlazan a la fuente. */
function listaCambios(z: Detalle, onZona?: (d: Detalle) => void): HTMLElement {
  const ol = el("ol", "cambios");
  for (const c of z.cambios ?? []) {
    const li = el("li", "cambio");
    const fecha = el("time", "cambio-fecha", FECHA_CORTA.format(new Date(`${c.fecha}T12:00:00Z`)));
    fecha.dateTime = c.fecha;
    const tono = c.texto.startsWith("Ucrania") ? "cambio-ucrania" : c.texto.startsWith("Rusia") ? "cambio-rusia" : "";
    let texto: HTMLElement;
    if (c.encuadre) {
      const b = el("button", `cambio-texto ${tono}`, c.texto);
      b.type = "button";
      b.title = "Ver en el mapa";
      const encuadre = c.encuadre;
      b.addEventListener("click", () => onZona?.({ ...z, encuadre }));
      texto = b;
    } else {
      texto = el("span", `cambio-texto ${tono}`, c.texto);
    }
    li.append(fecha, texto, enlace(c.url, "DeepState", "cambio-fuente"));
    ol.append(li);
  }
  return ol;
}
