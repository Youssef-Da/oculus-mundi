export type Categoria = "combate" | "aereo" | "explosion" | "ataque" | "masacre" | "detencion" | "protesta" | "disturbios" | "diplomacia" | "ciberataque" | "politica";

/** Orden de gravedad: de más a menos. */
export const CATEGORIAS: { id: Categoria; etiqueta: string }[] = [
  { id: "masacre", etiqueta: "Masacre" },
  { id: "aereo", etiqueta: "Ataque aéreo o con drones" },
  { id: "explosion", etiqueta: "Explosión" },
  { id: "combate", etiqueta: "Combate" },
  { id: "ataque", etiqueta: "Ataque" },
  { id: "ciberataque", etiqueta: "Ciberataque" },
  { id: "disturbios", etiqueta: "Disturbios" },
  { id: "detencion", etiqueta: "Detención o represión" },
  { id: "protesta", etiqueta: "Protesta" },
  { id: "diplomacia", etiqueta: "Diplomacia" },
  { id: "politica", etiqueta: "Política y justicia" },
];

export const etiquetaDe = (c: Categoria) => CATEGORIAS.find((x) => x.id === c)?.etiqueta ?? c;
