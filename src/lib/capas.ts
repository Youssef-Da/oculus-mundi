import type { Aire, CapaId, Estrecho, Estrechos, Fuente, Incidente, NivelSancion, PropiedadesCable, PropiedadesDisputa, Recurso, Sanciones, Transitos } from "../types";
import type { Barco } from "./ais";
import { decimal, entero } from "./numero";
import { formatDate, timeAgo } from "./time";

/** Las capas geopolíticas del botón «Capas»: qué son, sus colores y el contenido de sus fichas. Sin mapa ni DOM. */
export const CAPAS: { id: CapaId; nombre: string; detalle: string }[] = [
  { id: "cables", nombre: "Cables submarinos y estrechos", detalle: "Por dónde pasan internet y el petróleo, y dónde se pueden cortar" },
  { id: "fronteras", nombre: "Fronteras disputadas", detalle: "Territorios ocupados, reclamados o independientes de hecho" },
  { id: "sanciones", nombre: "Sanciones y embargos", detalle: "De la ONU, la Unión Europea y Estados Unidos" },
  { id: "recursos", nombre: "Recursos y dependencias", detalle: "Quién produce lo que mueve el mundo y quién lo necesita" },
  { id: "trafico", nombre: "Tráfico aéreo y marítimo", detalle: "Cielos a evitar, aviones militares y barcos en zonas de tensión" },
];
/** Las dos colorean países enteros: solo cabe una. */
const EXCLUYENTES: CapaId[] = ["sanciones", "recursos"];

export function alternarCapa(activas: ReadonlySet<CapaId>, id: CapaId): Set<CapaId> {
  const n = new Set(activas);
  if (n.delete(id)) return n;
  if (EXCLUYENTES.includes(id)) for (const x of EXCLUYENTES) n.delete(x);
  return n.add(id);
}

/** «#capas=cables,recursos:litio» para compartir lo que se está viendo; vacío sin capas. */
export function hashCapas(activas: ReadonlySet<CapaId>, recurso: string): string {
  const ids = CAPAS.filter((c) => activas.has(c.id)).map((c) => (c.id === "recursos" ? `recursos:${recurso}` : c.id));
  return ids.length ? `#capas=${ids.join(",")}` : "";
}

export function leerHashCapas(id: string | null): { activas: Set<CapaId>; recurso?: string } | null {
  if (!id?.startsWith("capas=")) return null;
  let activas = new Set<CapaId>();
  let recurso: string | undefined;
  for (const parte of id.slice(6).split(",")) {
    const [nombre, detalle] = parte.split(":");
    const capa = CAPAS.find((c) => c.id === nombre);
    if (!capa || activas.has(capa.id)) continue;
    activas = alternarCapa(activas, capa.id);
    if (capa.id === "recursos" && detalle) recurso = detalle;
  }
  return { activas, recurso };
}

// ---------------------------------------------------------------- Colores

export const COLOR_CABLE = "#3cc8f0";
export const COLOR_ESTRECHO = "#ffb000";
export const COLOR_INCIDENTE = "#ff5a4a";
export const COLOR_MARITIMA = "#2fc4b2";
export const COLOR_AVISO = "#f5a524";

export const SANCIONES: { id: NivelSancion; nombre: string; color: string }[] = [
  { id: "embargo", nombre: "Embargo amplio de Estados Unidos", color: "#c2185b" },
  { id: "economicas", nombre: "Restricciones económicas", color: "#f0603c" },
  { id: "armas", nombre: "Embargo de armas", color: "#f7b23b" },
  { id: "personas", nombre: "Solo personas y entidades", color: "#f4e3a1" },
];

/** Escalones de cada clase de indicador: a partir de qué valor se usa cada color, de menos a más. */
const ESCALA = ["#cfe8f7", "#86c5ec", "#3f97d8", "#1c62ad", "#0d3570"];
export const CORTES: Record<Recurso["clase"], number[]> = {
  produccion: [0.1, 1, 5, 15, 40],
  dependencia: [-Infinity, 0, 30, 60, 85],
  rentas: [0, 1, 5, 15, 30],
};
export function colorRecurso(clase: Recurso["clase"], valor: number): string {
  let i = 0;
  CORTES[clase].forEach((c, n) => valor >= c && (i = n));
  return ESCALA[i];
}
export function leyendaRecurso(clase: Recurso["clase"]): { color: string; texto: string }[] {
  const c = CORTES[clase];
  return ESCALA.map((color, i) => {
    if (c[i] === -Infinity) return { color, texto: "Exporta más de lo que importa" };
    return { color, texto: i === c.length - 1 ? `Más del ${c[i]} %` : `Del ${String(c[i]).replace(".", ",")} al ${c[i + 1]} %` };
  });
}

// ---------------------------------------------------------------- Fichas

export interface Seccion {
  titulo?: string;
  filas?: [string, string][];
  items?: { titulo: string; texto?: string; meta?: string; url?: string }[];
  barras?: { etiqueta: string; valor: number; texto: string }[];
  serie?: { valores: number[]; base?: number; desde: string; hasta: string; leyenda: string };
  nota?: string;
  fuentes?: Fuente[];
}
export interface Ficha {
  /** Identifica lo que se enseña: al repintar la misma ficha no se pierde el sitio. */
  clave: string;
  titulo: string;
  sub?: string;
  resumen?: string;
  secciones: Seccion[];
  /** País cuya ficha completa se puede abrir. */
  pais?: string;
}

const pct = (n: number) => `${decimal(n)} %`;
const punto = (t: string) => (/[.!?]$/.test(t) ? t : `${t}.`);

export function fichaCable(p: PropiedadesCable, incidentes: Incidente[]): Ficha {
  // Los sistemas se nombran de varias formas: «SEA-ME-WE 4», «SEA-ME-WE4»… Se comparan sin signos.
  const limpio = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "");
  const nombre = limpio(p.nombre.replace(/\(.*?\)/g, ""));
  const suyos = incidentes.filter((i) => nombre.length > 3 && limpio(i.titulo + i.texto).includes(nombre));
  const filas: [string, string][] = [];
  if (p.une) filas.push(["Une", p.une]);
  if (p.km) filas.push(["Longitud", `${entero(p.km)} km`]);
  if (p.servicio) filas.push(["En servicio", p.servicio]);
  if (p.operador) filas.push(["Operador", p.operador]);
  return {
    clave: `cable-${p.id}`,
    titulo: p.nombre,
    sub: "Cable submarino de telecomunicaciones",
    resumen: p.texto,
    secciones: [
      {
        filas,
        nota: p.trazado === "esquema" ? "Recorrido esquemático: une los puntos conocidos, pero no es el trazado real." : "Trazado de OpenStreetMap, hecho por voluntarios: puede estar incompleto o desfasado.",
        fuentes: [...(p.url ? [{ titulo: p.fuente ?? "Fuente", url: p.url }] : []), ...(p.trazado === "real" ? [{ titulo: "OpenStreetMap", url: "https://www.openstreetmap.org/copyright" }] : [])],
      },
      ...(suyos.length ? [{ titulo: "Incidentes", items: suyos.map((i) => ({ titulo: i.titulo, texto: i.texto, meta: `${formatDate(i.fecha)}. ${punto(i.atribucion)}`, url: i.fuentes[0]?.url })) }] : []),
    ],
  };
}

export function fichaIncidente(i: Incidente): Ficha {
  return {
    clave: `incidente-${i.id}`,
    titulo: i.titulo,
    sub: `Incidente en cables submarinos, ${formatDate(i.fecha)}`,
    resumen: i.texto,
    secciones: [{ filas: [["Atribución", i.atribucion]], nota: "El punto marca la zona del incidente, no el lugar exacto. La mayoría de las averías del mundo son accidentes de pesca o de anclas.", fuentes: i.fuentes }],
  };
}

export function fichaEstrecho(e: Estrecho, datos: Estrechos, t: Transitos | null): Ficha {
  const secciones: Seccion[] = [];
  const p = t?.pasos[e.id];
  if (t && p) {
    const cambio = Math.round((p.media7 / p.base - 1) * 100);
    secciones.push({
      titulo: "Barcos al día",
      filas: [
        ["Última semana", decimal(p.media7)],
        ["Antes, en 2023", decimal(p.base)],
        ["Diferencia", `${cambio > 0 ? "+" : cambio < 0 ? "−" : ""}${Math.abs(cambio)} %`],
        ...(p.petroleros7 === undefined ? [] : [["De ellos, petroleros", decimal(p.petroleros7)] as [string, string]]),
      ],
      serie: { valores: p.semanas, base: p.base, desde: "ene 2023", hasta: formatDate(t.hasta), leyenda: "Media semanal; a trazos, la de enero a octubre de 2023" },
      nota: `Hasta el ${formatDate(t.hasta)}. Se cuentan por su señal AIS: los barcos que la apagan no salen, y en zonas de guerra son muchos.`,
      fuentes: [{ titulo: "FMI, PortWatch", url: "https://portwatch.imf.org/" }, { titulo: "serie recogida por Global Oil Shock (CC BY 4.0)", url: "https://globaloilshock.com/en/data/strait-of-hormuz-ship-transits/" }],
    });
  }
  if (e.petroleo) {
    secciones.push({
      titulo: "Petróleo que lo cruza",
      barras: e.petroleo.map((v, i) => ({ etiqueta: datos.trimestres[i], valor: v, texto: decimal(v) })),
      nota: datos.nota,
      fuentes: datos.fuentes,
    });
  }
  return { clave: `estrecho-${e.id}`, titulo: e.nombre, sub: `Paso estratégico: ${e.entre}`, resumen: e.texto, secciones };
}

export function fichaDisputa(d: PropiedadesDisputa, tipo: string): Ficha {
  const filas: [string, string][] = [["Controla", d.controla]];
  if (d.reclama) filas.push(["Reclama", d.reclama]);
  if (d.desde) filas.push(["Desde", d.desde]);
  return { clave: `disputa-${d.id}`, titulo: d.nombre, sub: tipo, resumen: d.resumen, secciones: [{ filas, fuentes: d.fuentes }], pais: d.pais };
}

export function fichaSanciones(iso: string, nombre: string, s: Sanciones): Ficha | null {
  const p = s.paises[iso];
  if (!p) return null;
  return {
    clave: `sanciones-${iso}`,
    titulo: nombre,
    sub: SANCIONES.find((n) => n.id === p.nivel)!.nombre,
    secciones: [
      {
        titulo: p.regimenes.length === 1 ? "Un régimen de sanciones" : `${p.regimenes.length} regímenes de sanciones`,
        items: p.regimenes.map((r) => ({
          titulo: `${r.de.join(" y ")}: ${r.titulo.charAt(0).toLowerCase()}${r.titulo.slice(1)}`,
          texto: r.medidas.length ? punto(r.medidas.join(". ")) : undefined,
          meta: r.fecha ? `Última modificación: ${formatDate(r.fecha)}` : undefined,
          url: r.url,
        })),
        nota: `Datos leídos el ${formatDate(s.actualizado)}. El color es el de la medida más dura en vigor. No es asesoramiento legal.`,
        fuentes: [
          { titulo: "EU Sanctions Map", url: "https://www.sanctionsmap.eu/" },
          { titulo: "OFAC, Tesoro de EE. UU.", url: "https://ofac.treasury.gov/sanctions-programs-and-country-information" },
        ],
      },
    ],
    pais: iso,
  };
}

/** Los mayores productores de un recurso y lo concentrado que está. */
export function mayores(r: Recurso, cuantos: number): [string, number][] {
  return Object.entries(r.valores)
    .sort((a, b) => b[1] - a[1])
    .slice(0, cuantos);
}

export function fichaRecursos(iso: string, nombre: string, recursos: Recurso[], elegido: string): Ficha | null {
  const suyos = recursos.filter((r) => r.valores[iso] !== undefined);
  if (!suyos.length) return null;
  const produce = suyos.filter((r) => r.clase === "produccion").sort((a, b) => b.valores[iso] - a.valores[iso]);
  const secciones: Seccion[] = [];
  if (produce.length) {
    secciones.push({
      titulo: "Qué parte del mundo produce",
      barras: produce.map((r) => {
        const puesto = mayores(r, 300).findIndex(([p]) => p === iso) + 1;
        return { etiqueta: `${r.nombre} (${puesto}.º)`, valor: r.valores[iso], texto: pct(r.valores[iso]) };
      }),
    });
  }
  const filas = suyos.filter((r) => r.clase !== "produccion").map((r): [string, string] => {
    const v = r.valores[iso];
    return [r.nombre, r.clase === "dependencia" && v < 0 ? "Exportador neto" : `${pct(v)} ${r.clase === "rentas" ? "del PIB" : "importado"}`];
  });
  if (filas.length) secciones.push({ titulo: "De qué depende", filas, nota: suyos.some((r) => r.clase === "dependencia" && r.valores[iso] > 100) ? "Más del 100 %: importa también lo que reexporta o carga en barcos y aviones." : undefined });
  const fuentes = [...new Map(suyos.map((r) => [r.fuente.titulo, r.fuente])).values()];
  secciones.push({ nota: "Producción de 2024 o 2025, según el recurso; la de los minerales es una estimación. Los países con menos del 0,1 % no aparecen, y el USGS agrupa a los pequeños en «otros».", fuentes });
  return { clave: `recursos-${iso}-${elegido}`, titulo: nombre, sub: "Recursos y dependencias", secciones, pais: iso };
}

export function fichaAviso(nombre: string, avisos: Aire["avisos"]): Ficha {
  return {
    clave: `aviso-${avisos.map((a) => a.numero).join("-")}`,
    titulo: nombre,
    sub: "Espacio aéreo con aviso de zona de conflicto",
    resumen: "La Agencia de Seguridad Aérea de la Unión Europea (EASA) avisa a las aerolíneas del riesgo de volar aquí.",
    secciones: [
      {
        items: avisos.map((a) => ({ titulo: `${a.zona}: ${a.numero}`, meta: `Emitido el ${formatDate(a.desde)}, en vigor hasta el ${formatDate(a.hasta)}`, url: a.url })),
        nota: "Un aviso puede afectar solo a una parte del país o a ciertas altitudes: el boletín lo detalla. No sirve para planificar un vuelo.",
        fuentes: [{ titulo: "EASA", url: "https://www.easa.europa.eu/en/domains/air-operations/czibs" }],
      },
    ],
  };
}

export function fichaAvion(a: Aire["militares"][number], pais: string | null, hora: string, now: Date): Ficha {
  const filas: [string, string][] = [["Modelo (código OACI)", a.tipo || "Sin identificar"]];
  if (pais) filas.push(["Matriculado en", pais]);
  if (a.pies !== null) filas.push(["Altitud", `${entero(a.pies * 0.3048)} m`]);
  return {
    clave: `avion-${a.vuelo}-${a.lon}`,
    titulo: a.vuelo || "Avión militar",
    sub: "Aeronave militar en vuelo",
    secciones: [
      { filas, nota: `Posición de ${timeAgo(hora, now)}, no en directo: ya no está ahí. Solo se ven las aeronaves que emiten su posición y donde hay un receptor de voluntarios.`, fuentes: [{ titulo: "adsb.lol (ODbL)", url: "https://www.adsb.lol/" }] },
    ],
  };
}

export function fichaCielo(c: Aire["cielos"][number], hora: string, now: Date): Ficha {
  return {
    clave: `cielo-${c.id}`,
    titulo: c.nombre,
    sub: "Aviones en vuelo",
    resumen: c.n ? `${c.n} aviones de todo tipo en un radio de 460 km, ${timeAgo(hora, now)}.` : "Ningún avión visible en un radio de 460 km.",
    secciones: [{ nota: "Un cero puede ser un cielo cerrado o una zona sin receptores: en Sudán, el mar Rojo o el interior de Irán apenas los hay.", fuentes: [{ titulo: "adsb.lol (ODbL)", url: "https://www.adsb.lol/" }] }],
  };
}

export function fichaBarco(b: Barco): Ficha {
  const filas: [string, string][] = [["Tipo", b.tipo === "petrolero" ? "Petrolero o buque cisterna" : b.tipo === "carga" ? "Carguero" : "Otro"], ["Velocidad", `${decimal(b.nudos)} nudos`]];
  if (b.destino) filas.push(["Destino declarado", b.destino]);
  return {
    clave: `barco-${b.mmsi}`,
    titulo: b.nombre || `MMSI ${b.mmsi}`,
    sub: "Barco en el Báltico, en directo",
    secciones: [{ filas, nota: "El nombre y el destino los escribe la tripulación, y la señal se puede falsear.", fuentes: [{ titulo: "Fintraffic / digitraffic.fi (CC BY 4.0)", url: "https://www.digitraffic.fi/en/marine-traffic/" }] }],
  };
}
