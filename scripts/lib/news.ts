import type { Idioma } from "../../src/types";

export interface Canal {
  /** Dirección del canal RSS, RDF o Atom. */
  url: string;
  idioma: Idioma;
  /** Lo que el canal da por sabido en sus titulares (p. ej. el país de un medio local); cuenta para buscar. */
  contexto?: string;
}

export interface Medios {
  /** Canales de noticias de los que se leen las noticias cada hora. */
  canales: Canal[];
  /** Medios de confianza para cualquier conflicto. */
  confianza: string[];
  /** Listas propias de algunos conflictos (sustituyen a la general). */
  por_conflicto: Record<string, string[]>;
  /** Medios descartados también como fuente de eventos. */
  bloqueados: string[];
}

export const mediosPara = (m: Medios, id: string): string[] => m.por_conflicto[id] ?? m.confianza;
