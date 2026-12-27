import { decimal, entero } from "../lib/numero";
import { formatDate } from "../lib/time";
import type { CiudadFrente, Frente, PasoFrente } from "../types";
import { el } from "./dom";

const MES = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
/** Ciudades a la vista antes de pulsar «Ver todas». */
const CIUDADES_CERCA = 12;
const PASO_MS = 420;

const PERIODO: Record<Frente["ritmo"][number]["id"], string> = {
  "7": "Últimos 7 días",
  "30": "Últimos 30 días",
  "30-previos": "Los 30 anteriores",
  "365": "Último año",
};

export interface AccionesFrente {
  onCiudad: (c: CiudadFrente) => void;
  /** El paso elegido, o null al volver a hoy; `hoy` es el último. */
  onPaso: (paso: PasoFrente | null, hoy: PasoFrente) => void;
}

export interface SeccionFrente {
  nodo: HTMLElement;
  /** Llega después que el resto; null si no se ha podido cargar. */
  ponerHistoria: (pasos: PasoFrente[] | null) => void;
  /** Detiene la reproducción. */
  parar: () => void;
}

/** Lo que se sabe del frente: ritmo, historia mes a mes y ciudades cercanas. */
export function seccionFrente(f: Frente, on: AccionesFrente): SeccionFrente {
  const nodo = el("div", "frente");
  const historia = el("section", "panel-seccion");
  historia.append(el("h3", "", "El frente, mes a mes"), el("p", "sin-datos", "Cargando los mapas…"));
  let parar = () => {};
  nodo.append(ritmo(f), historia, ciudades(f, on.onCiudad));
  return {
    nodo,
    ponerHistoria: (pasos) => {
      if (!pasos || pasos.length < 2) {
        historia.replaceChildren(el("h3", "", "El frente, mes a mes"), el("p", "sin-datos", "No se han podido cargar los mapas anteriores."));
        return;
      }
      parar = montarHistoria(historia, pasos, on.onPaso);
    },
    parar: () => parar(),
  };
}

function ritmo(f: Frente): HTMLElement {
  const s = el("section", "panel-seccion");
  s.append(el("h3", "", "Cuánto se mueve el frente"));
  const t = el("table", "ritmo");
  const cab = el("tr");
  for (const x of ["Periodo", "Rusia ocupa", "Ucrania recupera"]) {
    const th = el("th", "", x);
    th.scope = "col";
    cab.append(th);
  }
  const thead = el("thead");
  thead.append(cab);
  const cuerpo = el("tbody");
  for (const r of f.ritmo) {
    const tr = el("tr");
    const th = el("th", "", PERIODO[r.id]);
    th.scope = "row";
    tr.append(th, el("td", "", `${entero(r.avance)} km²`), el("td", "", `${entero(r.recuperado)} km²`));
    cuerpo.append(tr);
  }
  t.append(thead, cuerpo);
  s.append(
    t,
    el(
      "p",
      "panel-nota",
      `${entero(f.km2)} km² ocupados, el ${decimal(f.pct)} % del país, y ${entero(f.gris)} km² en zona gris. Mapa de DeepState del ${formatDate(f.actualizado)}.` +
        (f.ataques.length ? ` Al acercar el mapa, ${f.ataques.length} flechas blancas marcan las direcciones de ataque rusas.` : ""),
    ),
  );
  return s;
}

function distancia(c: CiudadFrente): string {
  if (c.estado === "ocupada") return "ocupada";
  return `${c.estado === "gris" ? "zona gris, " : ""}a ${decimal(c.km ?? 0)} km`;
}

/** Cuánto se ha acercado o alejado el frente; vacío si son menos de 200 m, que es lo que baila el trazo. */
export function variacion(c: CiudadFrente): string {
  if (c.km === undefined || c.km_30 === undefined) return "";
  const d = Math.round((c.km - c.km_30) * 10) / 10;
  if (Math.abs(d) < 0.2) return "";
  return `${decimal(Math.abs(d))} km más ${d < 0 ? "cerca" : "lejos"} que hace 30 días`;
}

function ciudades(f: Frente, onCiudad: (c: CiudadFrente) => void): HTMLElement {
  const s = el("section", "panel-seccion");
  s.append(el("h3", "", "Ciudades junto al frente"));
  const ul = el("ul", "ciudades");
  const libres = f.ciudades.filter((c) => c.estado !== "ocupada");
  const orden = [...libres, ...f.ciudades.filter((c) => c.estado === "ocupada")];
  const filas = orden.map((c, i) => {
    const li = el("li");
    li.hidden = i >= CIUDADES_CERCA;
    const b = el("button", "ciudad");
    b.type = "button";
    b.title = `${c.oblast}. Ver en el mapa`;
    b.append(el("span", "ciudad-nombre", c.nombre), el("span", `ciudad-km ciudad-${c.estado}`, distancia(c)));
    const v = variacion(c);
    if (v) b.append(el("span", "ciudad-variacion", v));
    b.addEventListener("click", () => onCiudad(c));
    li.append(b);
    return li;
  });
  ul.append(...filas);
  s.append(ul);
  if (orden.length > CIUDADES_CERCA) {
    const mas = el("button", "panel-cerrar", `Ver las ${orden.length}, con las ocupadas`);
    mas.type = "button";
    mas.addEventListener("click", () => {
      for (const li of filas) li.hidden = false;
      mas.remove();
      filas[CIUDADES_CERCA].querySelector("button")?.focus();
    });
    s.append(mas);
  }
  s.append(el("p", "panel-nota", "En línea recta, del centro de la ciudad al territorio ocupado más cercano."));
  return s;
}

const NS = "http://www.w3.org/2000/svg";
function svg(tag: string, attrs: Record<string, string | number>, texto?: string): SVGElement {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  if (texto !== undefined) e.textContent = texto;
  return e;
}

const ANCHO = 366;
const ALTO = 120;
const IZQ = 44;
const ABAJO = 18;
const ARRIBA = 8;

/** Gráfico, barra de fechas y reproducción. Devuelve cómo pararla. */
function montarHistoria(s: HTMLElement, pasos: PasoFrente[], onPaso: AccionesFrente["onPaso"]): () => void {
  const ultimo = pasos.length - 1;
  const hoy = pasos[ultimo];
  const t = pasos.map((p) => Date.parse(p.fecha));
  const x = (i: number) => IZQ + ((ANCHO - IZQ - 6) * (t[i] - t[0])) / (t[ultimo] - t[0]);
  // La línea no parte de cero: el eje lleva sus cifras a la vista.
  const min = Math.floor(Math.min(...pasos.map((p) => p.km2)) / 10_000) * 10_000;
  const max = Math.ceil(Math.max(...pasos.map((p) => p.km2)) / 10_000) * 10_000;
  const y = (v: number) => ARRIBA + ((ALTO - ARRIBA - ABAJO) * (max - v)) / (max - min);

  const g = svg("svg", { viewBox: `0 0 ${ANCHO} ${ALTO}`, class: "historia-grafico", role: "img", "aria-label": `Territorio ocupado por Rusia: ${entero(pasos[0].km2)} km² el ${MES.format(t[0])} y ${entero(hoy.km2)} km² el ${MES.format(t[ultimo])}` });
  for (let v = min; v <= max; v += 10_000) {
    g.append(svg("line", { x1: IZQ, x2: ANCHO - 6, y1: y(v), y2: y(v), class: "eje" }), svg("text", { x: IZQ - 6, y: y(v) + 3.5, "text-anchor": "end" }, `${v / 1000} mil`));
  }
  for (const [i, p] of pasos.entries()) {
    if (p.fecha.slice(5) === "01-01") g.append(svg("text", { x: x(i), y: ALTO - 3, "text-anchor": "middle" }, p.fecha.slice(0, 4)));
  }
  g.append(svg("path", { d: pasos.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.km2).toFixed(1)}`).join(""), class: "linea" }));
  const guia = svg("line", { y1: ARRIBA, y2: ALTO - ABAJO, class: "guia" });
  const marca = svg("circle", { r: 4.5, class: "marca" });
  g.append(guia, marca);

  const texto = el("p", "historia-dato");
  const hito = el("p", "historia-hito");
  const barra = el("input", "historia-barra");
  barra.type = "range";
  barra.min = "0";
  barra.max = String(ultimo);
  barra.value = String(ultimo);
  barra.setAttribute("aria-label", "Fecha del mapa del frente");
  const ver = el("button", "panel-cerrar", "Reproducir");
  ver.type = "button";
  const volver = el("button", "panel-cerrar", "Volver a hoy");
  volver.type = "button";

  let actual = -1;
  let reloj = 0;
  const parar = () => {
    clearInterval(reloj);
    reloj = 0;
    ver.textContent = "Reproducir";
  };
  const poner = (i: number, avisar = true) => {
    if (i === actual) return;
    actual = i;
    const p = pasos[i];
    const lectura = `${MES.format(t[i])}: ${entero(p.km2)} km², el ${decimal(p.pct)} % del país`;
    barra.value = String(i);
    barra.setAttribute("aria-valuetext", lectura);
    texto.replaceChildren(el("b", "", MES.format(t[i])), document.createTextNode(` ${entero(p.km2)} km², el ${decimal(p.pct)} % del país`));
    hito.textContent = p.hito ? `${MES.format(Date.parse(p.hito.fecha))}: ${p.hito.texto}.` : "";
    for (const e of [guia, marca]) e.setAttribute(e === guia ? "x1" : "cx", x(i).toFixed(1));
    guia.setAttribute("x2", x(i).toFixed(1));
    marca.setAttribute("cy", y(p.km2).toFixed(1));
    volver.disabled = i === ultimo;
    if (avisar) onPaso(i === ultimo ? null : p, hoy);
  };
  poner(ultimo, false);

  barra.addEventListener("input", () => {
    parar();
    poner(Number(barra.value));
  });
  ver.addEventListener("click", () => {
    if (reloj) return parar();
    poner(actual === ultimo ? 0 : actual);
    ver.textContent = "Pausar";
    reloj = window.setInterval(() => {
      poner(actual + 1);
      if (actual === ultimo) parar();
    }, PASO_MS);
  });
  volver.addEventListener("click", () => {
    parar();
    poner(ultimo);
    barra.focus({ preventScroll: true });
  });
  // Pulsar o arrastrar sobre el gráfico elige la fecha más cercana.
  const desdePuntero = (e: PointerEvent) => {
    const caja = g.getBoundingClientRect();
    const px = ((e.clientX - caja.left) * ANCHO) / caja.width;
    parar();
    poner(pasos.reduce((m, _, i) => (Math.abs(x(i) - px) < Math.abs(x(m) - px) ? i : m), 0));
  };
  g.addEventListener("pointerdown", (e) => desdePuntero(e as PointerEvent));
  g.addEventListener("pointermove", (e) => (e as PointerEvent).buttons && desdePuntero(e as PointerEvent));

  const botones = el("div", "historia-botones");
  botones.append(ver, volver);
  s.replaceChildren(
    el("h3", "", "El frente, mes a mes"),
    texto,
    g as unknown as HTMLElement,
    barra,
    botones,
    hito,
    el("p", "panel-nota", "Territorio ocupado por Rusia, con Crimea y el Donbás de 2014. Al elegir otra fecha, el mapa enseña el frente de ese día; a trazos blancos, el de hoy. Mapas de DeepState."),
  );
  return parar;
}
