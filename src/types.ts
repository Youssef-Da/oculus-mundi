import type { FeatureCollection, MultiPolygon, Polygon } from "geojson";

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

export interface Evento {
  id: string;
  fecha: string;
  lat: number;
  lon: number;
  codigo: string;
  lugar: string;
  actores: string;
  url: string;
  conflicto: string;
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
  eventos_48h: number;
  /** Hora del fichero de GDELT más reciente incorporado con éxito. */
  eventos_hasta: string | null;
}
