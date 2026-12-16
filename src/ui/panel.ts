import { formatDate, timeAgo } from "../lib/time";
import type { Conflicto, Detalle, Noticia, Zonas } from "../types";
import { el, enlace } from "./dom";

export interface DatosPanel {
  conflicto: Conflicto;
  zonas: Zonas | null;
  noticias: Noticia[] | null;
  /** Eventos del conflicto en la ventana de tiempo elegida. */
  eventos: number;
  /** "24 h", "48 h" o "3 días". */
  ventana: string;
  now: Date;
  /** Zona por zona (óblasts, gobernaciones), si el conflicto lo tiene. */
  detalle?: Detalle[] | null;
  onZona?: (d: Detalle) => void;
  onClose: () => void;
}

export function renderPanel(panel: HTMLElement, d: DatosPanel): void {
  const { conflicto: c } = d;
  const cerrar = el("button", "panel-cerrar", "Cerrar");
  cerrar.type = "button";
  cerrar.addEventListener("click", d.onClose);

  const titulo = el("h2", "panel-titulo", c.nombre);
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
  if (d.noticias && d.noticias.length) {
    const ul = el("ul", "noticias");
    for (const n of d.noticias) {
      const li = el("li", "noticia");
      li.lang = n.idioma;
      li.append(enlace(n.url, n.titulo, "noticia-titulo"), el("span", "noticia-meta", `${n.medio}, ${timeAgo(n.fecha, d.now)}`));
      ul.append(li);
    }
    noticias.append(ul);
  } else {
    noticias.append(el("p", "sin-datos", "Sin noticias recientes de medios de confianza para este conflicto."));
  }

  panel.replaceChildren(...[cerrar, titulo, paises, resumen, zonas, porZona, noticias].filter((x): x is HTMLElement => x !== null));
  panel.hidden = false;
  panel.scrollTop = 0;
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
    ul.append(li);
  }
  s.append(ul);
  return s;
}
