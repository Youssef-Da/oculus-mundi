import type { FeatureCollection, MultiPolygon, Polygon } from "geojson";
import type { Categoria } from "./lib/categorias";

export type { Categoria };

export type Intensidad = "alta" | "media" | "baja";

export interface Faccion {
  id: string;
  nombre: string;
  color: string;
  /** Sus zonas solo se pintan con el conflicto abierto (el Gobierno en Georgia, Moldavia o Kosovo). */
  solo_al_abrir?: boolean;
}

export interface Fuente {
  titulo: string;
  url: string;
}

export interface Conflicto {
  id: string;
  nombre: string;
  paises: string[];
  centro: [number, number];
  /** [oeste, sur, este, norte] */
  encuadre: [number, number, number, number];
  intensidad: Intensidad;
  /** Para ordenar: Mediterráneo y Europa primero. */
  region: "mediterraneo" | "europa" | "africa" | "asia" | "america";
  /** Guerra o foco de crimen organizado. */
  tipo: "guerra" | "crimen";
  resumen: string;
  facciones: Faccion[];
  /** Búsqueda de sus noticias. Solo en conflicts.json: la web descarga los conflictos sin este campo. */
  terminos: string;
  /** YYYY-MM-DD */
  zonas_actualizadas: string;
  fuentes_zonas: Fuente[];
  /** Aclaración sobre lo que muestran (o no) las zonas. */
  nota_zonas?: string;
}

export interface PropiedadesZona {
  faccion: string;
  estado?: "disputada";
  nota?: string;
}

export type Zonas = FeatureCollection<Polygon | MultiPolygon, PropiedadesZona>;

/** Grupo de eventos del mismo lugar, categoría y día (UTC). */
export interface Evento {
  /** "<lat 2 dec>,<lon 2 dec>,<cat>,<YYYYMMDD>" */
  id: string;
  /** El más reciente del grupo. */
  fecha: string;
  lat: number;
  lon: number;
  cat: Categoria;
  codigo: string;
  /** ISO alfa-2 en minúsculas, o null si GDELT no lo da. */
  pais: string | null;
  lugar: string;
  /** Titular sacado de la URL, o null si no es legible. */
  titulo: string | null;
  url: string;
  /** Número de eventos del grupo. */
  n: number;
  conflicto: string | null;
}

/** Idiomas de la prensa que se lee. */
export const IDIOMAS = ["es", "en", "fr", "it", "de", "pt", "nl", "sv", "da", "no"] as const;
export type Idioma = (typeof IDIOMAS)[number];

export interface Noticia {
  titulo: string;
  medio: string;
  fecha: string;
  idioma: Idioma;
  url: string;
}

export interface Meta {
  actualizado: string;
  ok: boolean;
  errores: string[];
  eventos_24h: number;
  eventos_72h: number;
  /** Hora del fichero de GDELT más reciente incorporado con éxito. */
  eventos_hasta: string | null;
}

/** Una zona de un conflicto (óblast, gobernación) con lo que se calcula de su geometría. */
export interface Detalle {
  id: string;
  nombre: string;
  /** p. ej. "73 % ocupado" */
  cifra: string;
  /** [oeste, sur, este, norte] */
  encuadre: [number, number, number, number];
  texto: string;
  fuentes: Fuente[];
  /** Últimos cambios del frente, del más reciente al más antiguo. */
  cambios?: CambioFrente[];
}

/** El frente de un conflicto, calculado en cada actualización (frente/<conflicto>.json). */
export interface Frente {
  /** Hora del mapa del que sale (ISO). */
  actualizado: string;
  km2: number;
  pct: number;
  gris: number;
  ritmo: { id: "7" | "30" | "30-previos" | "365"; dias: number; avance: number; recuperado: number }[];
  /** Las ocupadas primero y después de la más cercana al frente a la más lejana. */
  ciudades: CiudadFrente[];
  /** rumbo: grados desde el norte, en el sentido de las agujas del reloj. */
  ataques: { lon: number; lat: number; rumbo: number }[];
}

export interface CiudadFrente {
  nombre: string;
  oblast: string;
  lon: number;
  lat: number;
  estado: "ocupada" | "gris" | "ucrania";
  /** Kilómetros del centro al territorio ocupado más cercano; no lo llevan las ocupadas. */
  km?: number;
  /** Lo mismo hace 30 días. */
  km_30?: number;
}

/** El frente en una fecha pasada (frente/<conflicto>-historia.json). */
export interface PasoFrente {
  /** AAAA-MM-DD */
  fecha: string;
  km2: number;
  pct: number;
  /** Lo ocupado desde 2022, sin Crimea ni el Donbás de 2014. */
  geometria: Polygon | MultiPolygon;
  hito?: { fecha: string; texto: string };
}

/** Balance de víctimas de un territorio, con la fecha del último parte. */
export interface Cifras {
  territorio: string;
  /** AAAA-MM-DD */
  hasta: string;
  filas: { etiqueta: string; valor: number }[];
  fuente: Fuente;
}

export interface CambioFrente {
  /** AAAA-MM-DD */
  fecha: string;
  texto: string;
  url: string;
  /** Si se conoce el lugar: [oeste, sur, este, norte] */
  encuadre?: [number, number, number, number];
}

export type TipoRegion = "de-facto" | "ocupada" | "ocupa" | "controlada" | "disputada" | "independentista" | "autonoma" | "grupos-armados" | "crimen-organizado";

export interface Region {
  id: string;
  nombre: string;
  tipo: TipoRegion;
  /** Quién la gobierna de hecho. */
  controla: string;
  /** Quién la reclama, si alguien. */
  reclama?: string;
  desde?: string;
  resumen: string;
  fuentes: Fuente[];
  /** [oeste, sur, este, norte], calculado de su geometría. */
  encuadre?: [number, number, number, number];
  /** Punto interior para el nombre en el mapa. */
  centro?: [number, number];
}

export interface Cargo {
  cargo: string;
  nombre: string;
  partido?: string;
  ideologia?: string;
  /** YYYY-MM-DD o YYYY-MM */
  desde?: string;
  info?: string;
  /** "es:Título" o "en:Título" */
  wiki?: string;
  /** Miniatura de Wikipedia, resuelta al generar los datos. */
  foto?: string;
}

export interface Gobierno {
  sistema: string;
  resumen: string;
  lideres: Cargo[];
  ministros: Cargo[];
  fuentes: Fuente[];
  /** YYYY-MM-DD */
  actualizado: string;
}

export interface Pais {
  /** ISO 3166-1 alfa-2 en minúsculas (Kosovo: xk). */
  iso: string;
  nombre: string;
  /** [oeste, sur, este, norte] */
  encuadre: [number, number, number, number];
  regiones: Region[];
  gobierno: Gobierno | null;
}

/** Lo que hace falta de cada país antes de abrir su ficha. */
export interface PaisIndice {
  iso: string;
  nombre: string;
  regiones: { nombre: string }[];
}

export interface PropiedadesPais {
  /** Id de la región, o "estado" para el territorio que controla el Gobierno. */
  region: string;
  tipo: TipoRegion | "estado";
}

export type ZonasPais = FeatureCollection<Polygon | MultiPolygon, PropiedadesPais>;

// Capas geopolíticas

export type CapaId = "cables" | "fronteras" | "sanciones" | "recursos" | "trafico";

export interface PropiedadesCable {
  id: string;
  nombre: string;
  /** «real»: de OpenStreetMap; «esquema»: recorrido aproximado entre puntos conocidos. */
  trazado: "real" | "esquema";
  km?: number;
  servicio?: string;
  operador?: string;
  une?: string;
  texto?: string;
  url?: string;
  fuente?: string;
}

export interface Incidente {
  id: string;
  /** AAAA-MM-DD */
  fecha: string;
  titulo: string;
  centro: [number, number];
  texto: string;
  atribucion: string;
  fuentes: Fuente[];
}

export interface Estrecho {
  id: string;
  nombre: string;
  entre: string;
  centro: [number, number];
  texto: string;
  /** Millones de barriles al día en cada uno de los `trimestres`. */
  petroleo?: number[];
}

export interface Estrechos {
  actualizado: string;
  trimestres: string[];
  nota: string;
  fuentes: Fuente[];
  estrechos: Estrecho[];
}

/** Barcos que cruzan los estrechos (live/capas/transitos.json). */
export interface Transitos {
  /** Último día de la serie, AAAA-MM-DD. */
  hasta: string;
  pasos: Record<string, { media7: number; base: number; petroleros7?: number; semanas: number[] }>;
}

export interface PropiedadesDisputa {
  id: string;
  nombre: string;
  tipo: TipoRegion | "maritima";
  /** ISO de la ficha de país de la que sale, si sale de una. */
  pais?: string;
  controla: string;
  reclama?: string;
  desde?: string;
  resumen: string;
  fuentes: Fuente[];
  encuadre?: [number, number, number, number];
  /** Es el punto de la disputa, no su contorno. */
  punto?: boolean;
}

/** De más a menos duro. */
export type NivelSancion = "embargo" | "economicas" | "armas" | "personas";

export interface Regimen {
  de: ("UE" | "ONU" | "EE. UU.")[];
  titulo: string;
  medidas: string[];
  /** Última modificación, AAAA-MM-DD. */
  fecha?: string;
  url: string;
}

/** Sanciones por país (live/capas/sanciones.json). */
export interface Sanciones {
  actualizado: string;
  paises: Record<string, { nivel: NivelSancion; regimenes: Regimen[] }>;
}

export interface AvisoAereo {
  zona: string;
  paises: string[];
  numero: string;
  /** AAAA-MM-DD */
  desde: string;
  hasta: string;
  url: string;
}

/** Espacio aéreo (live/capas/aire.json). */
export interface Aire {
  /** Hora de la foto de los aviones; null si no se pudo tomar. */
  hora: string | null;
  militares: { lon: number; lat: number; rumbo: number; tipo: string; vuelo: string; pais: string | null; pies: number | null }[];
  cielos: { id: string; nombre: string; lon: number; lat: number; n: number }[];
  avisos: AvisoAereo[];
  /** Cuándo se leyeron los avisos de EASA. */
  avisos_leidos: string | null;
}

export interface Recurso {
  id: string;
  nombre: string;
  clase: "produccion" | "dependencia" | "rentas";
  uso: string;
  anio: number;
  /** Por ISO: % de la producción mundial, o el propio indicador. */
  valores: Record<string, number>;
  fuente: Fuente;
}
