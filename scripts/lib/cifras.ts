import type { Cifras } from "../../src/types";

/** Tech for Palestine publica en JSON los partes del Ministerio de Sanidad de Gaza y de OCHA. */
export const URL_GAZA = "https://data.techforpalestine.org/api/v2/casualties_daily.min.json";
export const URL_CISJORDANIA = "https://data.techforpalestine.org/api/v2/west_bank_daily.min.json";
const WEB = "https://data.techforpalestine.org/";

type Dia = Record<string, unknown> & { report_date: string };

const num = (d: Dia | undefined, campo: string): number => {
  const v = d?.[campo];
  if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`falta ${campo} en el parte de ${d?.report_date}`);
  return v;
};
const dias = (datos: unknown): Dia[] => {
  if (!Array.isArray(datos) || !datos.length) throw new Error("sin partes");
  return (datos as Dia[]).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d?.report_date ?? "")).sort((a, b) => (a.report_date < b.report_date ? -1 : 1));
};

/**
 * Balance de Palestina. Las series rellenan los días sin parte copiando el anterior: aquí se busca el último parte real,
 * para no poner a una cifra una fecha que no es la suya.
 */
export function cifrasPalestina(gaza: unknown, cisjordania: unknown): Cifras[] {
  const g = dias(gaza);
  const ug = g.filter((d) => d.report_source !== "missing").at(-1);
  if (!ug) throw new Error("Gaza sin partes");
  const hace30 = new Date(Date.parse(ug.report_date) - 30 * 86_400_000).toISOString().slice(0, 10);
  const antes = g.filter((d) => d.report_date <= hace30).at(-1);
  const uc = dias(cisjordania).filter((d) => d.flash_source !== "fill").at(-1);
  if (!uc) throw new Error("Cisjordania sin partes");
  const filas = (d: Dia, campos: [string, string][]) => campos.map(([etiqueta, campo]) => ({ etiqueta, valor: num(d, campo) }));
  return [
    {
      territorio: "Gaza: víctimas desde el 7 de octubre de 2023",
      hasta: ug.report_date,
      filas: [
        ...filas(ug, [["Palestinos muertos", "ext_killed_cum"]]),
        ...(antes ? [{ etiqueta: "Añadidos al balance en 30 días", valor: num(ug, "ext_killed_cum") - num(antes, "ext_killed_cum") }] : []),
        ...filas(ug, [
          ["Niños muertos", "ext_killed_children_cum"],
          ["Mujeres muertas", "ext_killed_women_cum"],
          ["Sanitarios muertos", "ext_med_killed_cum"],
          ["Periodistas muertos", "ext_press_killed_cum"],
          ["Heridos", "ext_injured_cum"],
        ]),
      ],
      fuente: { titulo: "Ministerio de Sanidad de Gaza, vía Tech for Palestine", url: WEB },
    },
    {
      territorio: "Cisjordania: víctimas desde el 7 de octubre de 2023",
      hasta: uc.report_date,
      filas: filas(uc, [
        ["Palestinos muertos", "killed_cum"],
        ["Niños muertos", "killed_children_cum"],
        ["Heridos", "injured_cum"],
        ["Ataques de colonos", "settler_attacks_cum"],
        ["Desplazados", "displaced_persons_cum"],
      ]),
      fuente: { titulo: "OCHA, vía Tech for Palestine", url: WEB },
    },
  ];
}
