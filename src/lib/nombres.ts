import type { ExpressionSpecification } from "maplibre-gl";

export interface LugarPalestino {
  palestino: string;
  /** Todas las grafías con que el mapa puede rotular el lugar hoy. */
  actuales: string[];
  lon: number;
  lat: number;
  nota?: string;
}

/** Etiqueta base del mapa: español, luego alfabeto latino, luego el nombre local. */
const BASE: ExpressionSpecification = ["coalesce", ["get", "name:es"], ["get", "name:latin"], ["get", "name"]];

/**
 * Expresión de MapLibre que rotula los lugares de la Palestina histórica como
 * "Nombre palestino (nombre actual)". Los demás lugares quedan igual.
 */
export function expresionNombres(lugares: LugarPalestino[]): ExpressionSpecification {
  const ramas: (string | string[] | ExpressionSpecification)[] = [];
  const usados = new Set<string>();
  const añadir = (etiquetas: string[], salida: ExpressionSpecification) => {
    const nuevas = etiquetas.filter((x) => !usados.has(x));
    if (!nuevas.length) return;
    nuevas.forEach((x) => usados.add(x));
    ramas.push(nuevas, salida);
  };
  for (const l of lugares) {
    const iguales = (x: string) => x.toLowerCase() === l.palestino.toLowerCase();
    añadir(
      l.actuales.filter((x) => !iguales(x)),
      ["concat", l.palestino, " (", ["var", "base"], ")"],
    );
  }
  añadir(["Israel"], ["literal", "Palestina (Israel)"] as unknown as ExpressionSpecification);
  return ["let", "base", BASE, ["match", ["var", "base"], ...ramas, ["var", "base"]]] as unknown as ExpressionSpecification;
}
