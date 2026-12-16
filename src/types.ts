import type { FeatureCollection, MultiPolygon, Polygon } from "geojson";
import type { Categoria } from "./lib/categorias";

export type { Categoria };

export type Intensidad = "alta" | "media" | "baja";

export interface Faccion {
  id: string;
  nombre: string;
  color: string;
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
  terminos_gdelt: string;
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

export interface Noticia {
  titulo: string;
  medio: string;
  fecha: string;
  idioma: "es" | "en";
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
