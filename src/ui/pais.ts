import { formatDate, timeAgo } from "../lib/time";
import type { Cargo, Noticia, Pais, Region, TipoRegion } from "../types";
import { accionesPanel } from "./aviso";
import { el, enlace } from "./dom";

export const TIPOS_REGION: { id: TipoRegion | "estado"; nombre: string; color: string }[] = [
  { id: "estado", nombre: "Bajo control del Gobierno", color: "#d9dee4" },
  { id: "ocupada", nombre: "Ocupada por otro Estado", color: "#d0473c" },
  { id: "ocupa", nombre: "Territorio ajeno que ocupa", color: "#8c2a3c" },
  { id: "controlada", nombre: "Territorio en disputa bajo su control", color: "#c4875a" },
  { id: "de-facto", nombre: "Independiente de facto", color: "#a66bd6" },
  { id: "grupos-armados", nombre: "En manos de grupos armados", color: "#e0812f" },
  { id: "crimen-organizado", nombre: "Dominada por el crimen organizado", color: "#d6609e" },
  { id: "disputada", nombre: "Reclamada por otro Estado", color: "#e8b730" },
  { id: "independentista", nombre: "Movimiento independentista", color: "#3fa6e0" },
  { id: "autonoma", nombre: "Autonomía especial", color: "#4fb07a" },
];
export const COLOR_TIPO = new Map(TIPOS_REGION.map((t) => [t.id, t.color]));
const NOMBRE_TIPO = new Map(TIPOS_REGION.map((t) => [t.id, t.nombre]));

export interface DatosPais {
  pais: Pais;
  vista: "regiones" | "gobierno";
  now: Date;
  /** Últimas noticias del país; undefined mientras se cargan y null si no se han podido cargar. */
  noticias?: Noticia[] | null;
  onVista: (v: "regiones" | "gobierno") => void;
  onRegion: (r: Region) => void;
  onEnlace: () => void;
  onClose: () => void;
}

/** Tiempo en el cargo: "desde marzo de 2023, hace 3 años". */
export function antiguedad(desde: string, now: Date): string {
  const [a, m, d] = desde.split("-").map(Number);
  if (!a) return "";
  const inicio = new Date(Date.UTC(a, (m || 1) - 1, d || 1));
  const fecha = d ? formatDate(desde) : m ? inicio.toLocaleDateString("es-ES", { month: "long", year: "numeric", timeZone: "UTC" }) : String(a);
  const meses = (now.getUTCFullYear() - a) * 12 + now.getUTCMonth() - ((m || 1) - 1);
  const lleva =
    meses < 1 ? "menos de un mes" : meses < 12 ? `${meses} ${meses === 1 ? "mes" : "meses"}` : `${Math.floor(meses / 12)} ${meses < 24 ? "año" : "años"}`;
  return `Desde ${d ? "el " : ""}${fecha} (${lleva})`;
}

function iniciales(nombre: string): string {
  return nombre
    .split(/\s+/)
    .filter((p) => /^\p{Lu}/u.test(p))
    .slice(0, 2)
    .map((p) => p[0])
    .join("");
}

function foto(c: Cargo, clase: string): HTMLElement {
  const marco = el("div", `foto ${clase}`);
  marco.append(el("span", "foto-iniciales", iniciales(c.nombre)));
  if (c.foto) {
    const img = el("img");
    img.src = c.foto;
    img.alt = c.nombre;
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    img.addEventListener("error", () => img.remove());
    marco.append(img);
  }
  return marco;
}

function enlaceWiki(c: Cargo): HTMLElement {
  if (!c.wiki) return el("span", "cargo-nombre", c.nombre);
  const [idioma, ...resto] = c.wiki.split(":");
  const url = `https://${idioma}.wikipedia.org/wiki/${encodeURIComponent(resto.join(":").replace(/ /g, "_"))}`;
  return enlace(url, c.nombre, "cargo-nombre");
}

function fichaCargo(c: Cargo, now: Date, grande: boolean): HTMLElement {
  const fila = el("article", grande ? "cargo cargo-lider" : "cargo");
  const datos = el("div", "cargo-datos");
  datos.append(el("p", "cargo-puesto", c.cargo), enlaceWiki(c));
  const partido = [c.partido, c.ideologia].filter(Boolean).join(" · ");
  if (partido) datos.append(el("p", "cargo-partido", partido));
  if (c.desde) datos.append(el("p", "cargo-desde", antiguedad(c.desde, now)));
  if (c.info) datos.append(el("p", "cargo-info", c.info));
  fila.append(foto(c, grande ? "foto-grande" : "foto-peque"), datos);
  return fila;
}

function fuentes(lista: { titulo: string; url: string }[], prefijo: string): HTMLElement {
  const p = el("p", "panel-fecha", prefijo);
  lista.forEach((f, i) => {
    if (i) p.append(document.createTextNode(", "));
    p.append(enlace(f.url, f.titulo));
  });
  p.append(document.createTextNode("."));
  return p;
}

function fichaRegion(r: Region, onRegion: (r: Region) => void): HTMLElement {
  const li = el("li", "region");
  li.style.setProperty("--color", COLOR_TIPO.get(r.tipo) ?? "#888");
  const cab = el("button", "region-cab");
  cab.type = "button";
  cab.append(el("span", "region-tipo", NOMBRE_TIPO.get(r.tipo) ?? r.tipo), el("span", "region-nombre", r.nombre));
  cab.addEventListener("click", () => onRegion(r));
  li.append(cab);
  // Sin punto doble cuando un texto acaba en abreviatura («EE. UU.»).
  const quien = [`Controla: ${r.controla}`, r.reclama ? `Reclama: ${r.reclama}` : "", r.desde ? `Desde ${r.desde}` : ""]
    .filter(Boolean)
    .map((t, i, ts) => (i < ts.length - 1 && !t.endsWith(".") ? `${t}.` : t))
    .join(" ");
  li.append(el("p", "region-quien", quien.endsWith(".") ? quien : `${quien}.`), el("p", "region-resumen", r.resumen));
  if (r.fuentes.length) li.append(fuentes(r.fuentes, "Fuentes: "));
  return li;
}

/** Ficha de un país en el panel lateral: sus regiones o su Gobierno. */
export function renderPais(panel: HTMLElement, d: DatosPais): void {
  const { pais: p } = d;
  const acciones = accionesPanel(d.onEnlace, d.onClose);
  const titulo = el("h2", "panel-titulo", p.nombre);
  titulo.id = "panel-titulo";
  const sub = el("p", "panel-paises", p.gobierno?.sistema ?? "País");

  const pestanas = el("div", "pestanas");
  pestanas.setAttribute("role", "group");
  pestanas.setAttribute("aria-label", "Vista de la ficha");
  for (const [v, texto] of [
    ["regiones", "Territorio y regiones"],
    ["gobierno", "Ver gobierno"],
  ] as const) {
    const b = el("button", "pestana", texto);
    b.type = "button";
    b.dataset.foco = v;
    b.setAttribute("aria-pressed", String(d.vista === v));
    b.disabled = v === "gobierno" && !p.gobierno;
    b.addEventListener("click", () => d.vista !== v && d.onVista(v));
    pestanas.append(b);
  }

  const cuerpo: HTMLElement[] = [];
  if (d.vista === "gobierno" && p.gobierno) {
    const g = p.gobierno;
    cuerpo.push(el("p", "panel-resumen", g.resumen));
    const lideres = el("section", "panel-seccion");
    lideres.append(el("h3", "", g.lideres.length > 1 ? "Jefatura del Estado y del Gobierno" : "Jefatura del Estado"));
    for (const c of g.lideres) lideres.append(fichaCargo(c, d.now, true));
    cuerpo.push(lideres);
    if (g.ministros.length) {
      const min = el("section", "panel-seccion");
      min.append(el("h3", "", "Ministros importantes"));
      for (const c of g.ministros) min.append(fichaCargo(c, d.now, false));
      cuerpo.push(min);
    }
    const pie = el("section", "panel-seccion");
    pie.append(fuentes(g.fuentes, `Datos a ${formatDate(g.actualizado)}. Fuentes: `), el("p", "panel-nota", "Fotos de Wikipedia y Wikimedia Commons."));
    cuerpo.push(pie);
  } else {
    const sec = el("section", "panel-seccion");
    sec.append(el("h3", "", "Quién controla qué"));
    const presentes = new Set<string>(["estado", ...p.regiones.map((r) => r.tipo)]);
    const ley = el("ul", "leyenda");
    for (const t of TIPOS_REGION.filter((x) => presentes.has(x.id))) {
      const li = el("li");
      const m = el("span", "leyenda-muestra");
      m.style.setProperty("--color", t.color);
      li.append(m, document.createTextNode(t.nombre));
      ley.append(li);
    }
    sec.append(ley);
    if (p.regiones.length) {
      const ul = el("ul", "regiones");
      for (const r of p.regiones) ul.append(fichaRegion(r, d.onRegion));
      sec.append(ul);
    } else {
      sec.append(el("p", "sin-datos", "Sin regiones ocupadas, disputadas ni independentistas destacables: el Gobierno controla todo el territorio."));
    }
    cuerpo.push(sec);
    cuerpo.push(seccionNoticias(d.noticias, d.now));
  }

  panel.replaceChildren(acciones, titulo, sub, pestanas, ...cuerpo);
  panel.hidden = false;
}

/** Últimas noticias del país, de medios de confianza. */
function seccionNoticias(noticias: Noticia[] | null | undefined, now: Date): HTMLElement {
  const s = el("section", "panel-seccion");
  s.append(el("h3", "", "Últimas noticias"));
  if (noticias === undefined) {
    s.append(el("p", "sin-datos", "Cargando noticias…"));
  } else if (noticias === null) {
    s.append(el("p", "sin-datos", "No se han podido cargar las noticias. Compruebe la conexión y vuelva a abrir la ficha."));
  } else if (!noticias.length) {
    s.append(el("p", "sin-datos", "Sin noticias recientes de medios de confianza sobre este país."));
  } else {
    const ul = el("ul", "noticias");
    for (const n of noticias) {
      const li = el("li", "noticia");
      li.lang = n.idioma;
      li.append(enlace(n.url, n.titulo, "noticia-titulo"), el("span", "noticia-meta", `${n.medio}, ${timeAgo(n.fecha, now)}${n.idioma === "es" ? "" : ` · ${n.idioma.toUpperCase()}`}`));
      ul.append(li);
    }
    s.append(ul);
  }
  return s;
}
