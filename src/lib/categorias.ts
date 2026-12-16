export type Categoria = "combate" | "aereo" | "explosion" | "ataque" | "masacre" | "detencion" | "protesta" | "disturbios";

/** Orden de gravedad: de más a menos. */
export const CATEGORIAS: { id: Categoria; etiqueta: string }[] = [
  { id: "masacre", etiqueta: "Masacre" },
  { id: "aereo", etiqueta: "Ataque aéreo o con drones" },
  { id: "explosion", etiqueta: "Explosión" },
  { id: "combate", etiqueta: "Combate" },
  { id: "ataque", etiqueta: "Ataque" },
  { id: "disturbios", etiqueta: "Disturbios" },
  { id: "detencion", etiqueta: "Detención o represión" },
  { id: "protesta", etiqueta: "Protesta" },
];

export const etiquetaDe = (c: Categoria) => CATEGORIAS.find((x) => x.id === c)?.etiqueta ?? c;
