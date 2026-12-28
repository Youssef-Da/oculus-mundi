import type { Categoria } from "../types";

/** Trazo de un icono en una caja de 24×24: relleno o línea. */
interface Parte {
  d: string;
  modo: "relleno" | "linea";
  /** Recorte en negro sobre el relleno (ojos, huecos). */
  hueco?: boolean;
}

/** Iconos propios de cada categoría, en el estilo de pictograma blanco con contorno negro. */
export const ICONOS: Record<Categoria, Parte[]> = {
  combate: [
    { d: "M4 4 L18 18 M20 4 L6 18", modo: "linea" },
    { d: "M15 21 L21 15 M3 15 L9 21", modo: "linea" },
  ],
  aereo: [
    { d: "M12 2 C13 2 13.5 3 13.5 5 V9 L22 13.5 V15.5 L13.5 13 V18 L16 20 V21.5 L12 20.5 L8 21.5 V20 L10.5 18 V13 L2 15.5 V13.5 L10.5 9 V5 C10.5 3 11 2 12 2 Z", modo: "relleno" },
  ],
  explosion: [
    { d: "M12 1 L14.2 7.2 L20.5 4.5 L17.3 10.3 L23 13 L16.6 14.2 L18 21 L12.6 16.8 L8 22 L8.1 15.6 L1.5 15.5 L6.6 11.2 L2.8 5.6 L9.2 7.6 Z", modo: "relleno" },
  ],
  ataque: [
    { d: "M12 4.5 A7.5 7.5 0 1 1 11.99 4.5 Z M12 1 V7 M12 17 V23 M1 12 H7 M17 12 H23", modo: "linea" },
    { d: "M12 10 A2 2 0 1 1 11.99 10 Z", modo: "relleno" },
  ],
  masacre: [
    { d: "M12 2 C17 2 20 5.5 20 10 C20 12.8 18.8 14.6 17 15.6 V19 H7 V15.6 C5.2 14.6 4 12.8 4 10 C4 5.5 7 2 12 2 Z M8.5 19 H15.5 V22 H8.5 Z", modo: "relleno" },
    { d: "M9 8.5 A2 2 0 1 1 8.99 8.5 Z M15 8.5 A2 2 0 1 1 14.99 8.5 Z M12 12.5 L13.2 14.5 H10.8 Z", modo: "relleno", hueco: true },
  ],
  detencion: [
    { d: "M7.5 11 A4.5 4.5 0 1 1 7.49 11 Z M16.5 11 A4.5 4.5 0 1 1 16.49 11 Z M7.5 11 V7 C7.5 4 16.5 4 16.5 7 V11", modo: "linea" },
  ],
  protesta: [
    { d: "M3 9.5 H7 L16 4 V20 L7 14.5 H3 Z M7.5 15 L9.5 21 H12 L10.5 15.5", modo: "relleno" },
    { d: "M18.5 8.5 C20.5 10.3 20.5 13.7 18.5 15.5", modo: "linea" },
  ],
  // Edificio con columnas: una embajada.
  diplomacia: [{ d: "M12 2 L22 7 V9 H2 V7 Z M4 10 H7 V18 H4 Z M10.5 10 H13.5 V18 H10.5 Z M17 10 H20 V18 H17 Z M2 19 H22 V22 H2 Z", modo: "relleno" }],
  // Rayo dentro de una pantalla: un ataque informático.
  ciberataque: [
    { d: "M2 4 H22 V17 H2 Z M9 21 H15 M12 17 V21", modo: "linea" },
    { d: "M13.5 6 L8.5 11.5 H11.5 L10 15.5 L15.5 9.5 H12.5 Z", modo: "relleno" },
  ],
  // Balanza: la política y los tribunales.
  politica: [
    { d: "M12 3 V20 M7 21 H17 M4 6 H20", modo: "linea" },
    { d: "M4 7 L1.5 13 A2.7 2.7 0 0 0 6.5 13 Z M20 7 L17.5 13 A2.7 2.7 0 0 0 22.5 13 Z", modo: "relleno" },
  ],
  disturbios: [
    { d: "M12.5 1.5 C14 6 19 8.5 19 14.5 A7 7 0 0 1 5 14.5 C5 11 7 9.5 7.5 7 C9.3 8.4 10 10.2 10 11.8 C11.8 9.6 12.8 6 12.5 1.5 Z", modo: "relleno" },
  ],
};

/** Dibuja el icono en un canvas ya escalado: contorno negro grueso y figura blanca encima. */
export function dibujarIcono(ctx: CanvasRenderingContext2D, cat: Categoria, x: number, y: number, lado: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(lado / 24, lado / 24);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const partes = ICONOS[cat];
  for (const p of partes) {
    if (p.hueco) continue;
    const path = new Path2D(p.d);
    ctx.strokeStyle = "#0a0a0a";
    ctx.lineWidth = p.modo === "linea" ? 6 : 3.5;
    ctx.stroke(path);
  }
  for (const p of partes) {
    const path = new Path2D(p.d);
    if (p.modo === "relleno") {
      ctx.fillStyle = p.hueco ? "#0a0a0a" : "#ffffff";
      ctx.fill(path, "evenodd");
    } else {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.4;
      ctx.stroke(path);
    }
  }
  ctx.restore();
}

/** El mismo icono como SVG para la interfaz (hereda el color del texto). */
export function svgIcono(cat: Categoria, clase = "icono"): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", clase);
  svg.setAttribute("aria-hidden", "true");
  for (const p of ICONOS[cat]) {
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", p.d);
    if (p.modo === "relleno") {
      path.setAttribute("fill", p.hueco ? "var(--fondo-icono, #0b0f14)" : "currentColor");
      path.setAttribute("fill-rule", "evenodd");
    } else {
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "currentColor");
      path.setAttribute("stroke-width", "2.2");
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
    }
    svg.append(path);
  }
  return svg;
}

/** Iconos de los botones de la interfaz (24×24, línea). */
export const UI: Record<"buscar" | "filtros" | "campana" | "cerrar" | "mundo" | "flecha" | "capas", string> = {
  buscar: "M10.5 4 A6.5 6.5 0 1 1 10.49 4 Z M15.5 15.5 L21 21",
  filtros: "M4 6 H20 M4 12 H20 M4 18 H20 M9 4 V8 M15 10 V14 M7 16 V20",
  campana: "M6 17 V11 A6 6 0 0 1 18 11 V17 L20 19 H4 Z M10 21 H14",
  cerrar: "M6 6 L18 18 M18 6 L6 18",
  mundo: "M12 3 A9 9 0 1 1 11.99 3 Z M3 12 H21 M12 3 C15 6 15 18 12 21 C9 18 9 6 12 3",
  flecha: "M6 9 L12 15 L18 9",
  capas: "M12 3 L21 8 L12 13 L3 8 Z M3 12.5 L12 17.5 L21 12.5 M3 17 L12 22 L21 17",
};

export function svgUI(nombre: keyof typeof UI): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "icono-ui");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", UI[nombre]);
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "2");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  svg.append(path);
  return svg;
}
