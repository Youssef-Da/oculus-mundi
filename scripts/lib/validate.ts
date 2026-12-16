import type { Conflicto } from "../../src/types";

const COLOR = /^#[0-9a-fA-F]{6}$/;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const INTENSIDADES = ["alta", "media", "baja"];

const esNumero = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const esTexto = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

export function validateConflicts(data: unknown): string[] {
  if (!Array.isArray(data)) return ["conflicts.json debe ser una lista"];
  const errores: string[] = [];
  const ids = new Set<string>();
  data.forEach((c: any, i) => {
    const p = `conflicto ${c?.id ?? i}`;
    if (!esTexto(c?.id)) errores.push(`${p}: falta id`);
    else if (ids.has(c.id)) errores.push(`${p}: id duplicado`);
    else ids.add(c.id);
    for (const campo of ["nombre", "resumen", "terminos_gdelt"]) {
      if (!esTexto(c?.[campo])) errores.push(`${p}: falta ${campo}`);
    }
    if (!Array.isArray(c?.paises) || c.paises.length === 0) errores.push(`${p}: faltan paises`);
    if (!INTENSIDADES.includes(c?.intensidad)) errores.push(`${p}: intensidad inválida`);
    if (!Array.isArray(c?.centro) || c.centro.length !== 2 || !c.centro.every(esNumero)) {
      errores.push(`${p}: centro inválido`);
    }
    const e = c?.encuadre;
    if (!Array.isArray(e) || e.length !== 4 || !e.every(esNumero) || e[0] >= e[2] || e[1] >= e[3]) {
      errores.push(`${p}: encuadre inválido`);
    }
    if (!FECHA.test(c?.zonas_actualizadas ?? "") || Number.isNaN(Date.parse(c.zonas_actualizadas))) {
      errores.push(`${p}: zonas_actualizadas no es una fecha YYYY-MM-DD`);
    }
    if (!Array.isArray(c?.facciones) || c.facciones.length === 0) {
      errores.push(`${p}: faltan facciones`);
    } else {
      for (const f of c.facciones) {
        if (!esTexto(f?.id) || !esTexto(f?.nombre)) errores.push(`${p}: facción sin id o nombre`);
        if (!COLOR.test(f?.color ?? "")) errores.push(`${p}: color inválido en ${f?.id}`);
      }
    }
    for (const grupo of String(c?.terminos_gdelt ?? "").match(/\([^()]*\)/g) ?? []) {
      if (!/\sOR\s/.test(grupo)) errores.push(`${p}: terminos_gdelt tiene paréntesis sin OR: ${grupo}`);
    }
    if (c?.nota_zonas !== undefined && !esTexto(c.nota_zonas)) errores.push(`${p}: nota_zonas vacía`);
    if (!Array.isArray(c?.fuentes_zonas) || c.fuentes_zonas.length === 0) {
      errores.push(`${p}: faltan fuentes_zonas`);
    } else if (!c.fuentes_zonas.every((f: any) => esTexto(f?.titulo) && /^https?:\/\//.test(f?.url ?? ""))) {
      errores.push(`${p}: fuente inválida`);
    }
  });
  return errores;
}

export function validateZones(conflict: Conflicto, fc: unknown): string[] {
  const f = fc as any;
  if (f?.type !== "FeatureCollection" || !Array.isArray(f.features)) {
    return [`zonas de ${conflict.id}: no es un FeatureCollection`];
  }
  const facciones = new Set(conflict.facciones.map((x) => x.id));
  const errores: string[] = [];
  f.features.forEach((feat: any, i: number) => {
    const p = `zonas de ${conflict.id}, feature ${i}`;
    const t = feat?.geometry?.type;
    if (t !== "Polygon" && t !== "MultiPolygon") errores.push(`${p}: geometría ${t} no es un polígono`);
    if (!facciones.has(feat?.properties?.faccion)) {
      errores.push(`${p}: facción desconocida ${feat?.properties?.faccion}`);
    }
    const estado = feat?.properties?.estado;
    if (estado !== undefined && estado !== "disputada") errores.push(`${p}: estado inválido`);
  });
  return errores;
}

const DOMINIO = /^(?!www\.)[a-z0-9-]+(\.[a-z0-9-]+)+$/;

export function validateMedios(m: unknown): string[] {
  const e: string[] = [];
  const o = m as Partial<Record<string, unknown>>;
  const lista = (v: unknown, nombre: string, vacia = false): string[] => {
    if (!Array.isArray(v) || (!vacia && v.length === 0)) {
      e.push(`${nombre}: debe ser una lista${vacia ? "" : " no vacía"}`);
      return [];
    }
    for (const d of v) if (typeof d !== "string" || !DOMINIO.test(d)) e.push(`${nombre}: dominio no válido ${JSON.stringify(d)}`);
    return v as string[];
  };
  const permitidos = new Set(lista(o?.confianza, "confianza"));
  const por = o?.por_conflicto;
  if (typeof por !== "object" || por === null || Array.isArray(por)) e.push("por_conflicto: debe ser un objeto");
  else for (const [id, v] of Object.entries(por)) for (const d of lista(v, `por_conflicto.${id}`)) permitidos.add(d);
  for (const d of lista(o?.bloqueados, "bloqueados", true)) if (permitidos.has(d)) e.push(`${d}: está a la vez permitido y bloqueado`);
  return e;
}
