import { type Conflicto, IDIOMAS } from "../../src/types";

const COLOR = /^#[0-9a-fA-F]{6}$/;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const INTENSIDADES = ["alta", "media", "baja"];
export const REGIONES = ["mediterraneo", "europa", "africa", "asia", "america"] as const;
const TIPOS = ["guerra", "crimen"];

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
    for (const campo of ["nombre", "resumen", "terminos"]) {
      if (!esTexto(c?.[campo])) errores.push(`${p}: falta ${campo}`);
    }
    if (!Array.isArray(c?.paises) || c.paises.length === 0) errores.push(`${p}: faltan paises`);
    if (!INTENSIDADES.includes(c?.intensidad)) errores.push(`${p}: intensidad inválida`);
    if (!(REGIONES as readonly string[]).includes(c?.region)) errores.push(`${p}: región inválida`);
    if (!TIPOS.includes(c?.tipo)) errores.push(`${p}: tipo inválido (guerra o crimen)`);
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
    for (const grupo of String(c?.terminos ?? "").match(/\([^()]*\)/g) ?? []) {
      if (!/\sOR\s/.test(grupo)) errores.push(`${p}: terminos tiene paréntesis sin OR: ${grupo}`);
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
  if (!Array.isArray(o?.canales) || o.canales.length === 0) e.push("canales: debe ser una lista no vacía");
  else {
    const vistos = new Set<string>();
    for (const c of o.canales as any[]) {
      const url = typeof c?.url === "string" ? c.url : "";
      if (!/^https:\/\/[^\s]+$/.test(url)) e.push(`canales: dirección no válida ${JSON.stringify(c?.url)}`);
      if (vistos.has(url)) e.push(`canales: ${url} está repetido`);
      vistos.add(url);
      if (!(IDIOMAS as readonly string[]).includes(c?.idioma)) e.push(`canales: ${url} tiene un idioma que no es ${IDIOMAS.join(", ")}`);
      if (c?.contexto !== undefined && (typeof c.contexto !== "string" || !c.contexto.trim())) e.push(`canales: ${url} tiene un contexto vacío`);
    }
  }
  return e;
}

export function validateNombres(data: unknown): string[] {
  const e: string[] = [];
  const o = data as { fuentes?: unknown; lugares?: unknown };
  if (!Array.isArray(o?.fuentes) || o.fuentes.length === 0) e.push("nombres: faltan fuentes");
  if (!Array.isArray(o?.lugares) || o.lugares.length === 0) return [...e, "nombres: faltan lugares"];
  const vistos = new Map<string, string>();
  for (const l of o.lugares as any[]) {
    if (!esTexto(l?.palestino)) {
      e.push(`nombres: lugar sin nombre palestino (${JSON.stringify(l?.actuales)})`);
      continue;
    }
    if (!Array.isArray(l.actuales) || l.actuales.length === 0 || !l.actuales.every(esTexto)) e.push(`${l.palestino}: faltan nombres actuales`);
    else
      for (const a of l.actuales) {
        const previo = vistos.get(a);
        if (previo && previo !== l.palestino) e.push(`${a}: está en ${previo} y en ${l.palestino}`);
        vistos.set(a, l.palestino);
      }
    if (!esNumero(l.lon) || !esNumero(l.lat)) e.push(`${l.palestino}: coordenadas inválidas`);
  }
  return e;
}

const TIPOS_REGION = ["de-facto", "ocupada", "ocupa", "controlada", "disputada", "independentista", "autonoma", "grupos-armados", "crimen-organizado"];
const esCaja = (e: any) => Array.isArray(e) && e.length === 4 && e.every(esNumero) && e[0] < e[2] && e[1] < e[3];
const esFuente = (f: any) => esTexto(f?.titulo) && /^https?:\/\//.test(f?.url ?? "");

/** paises.json: fichas de país con sus regiones y su Gobierno. */
export function validatePaises(data: unknown): string[] {
  if (!Array.isArray(data)) return ["paises.json debe ser una lista"];
  const errores: string[] = [];
  const isos = new Set<string>();
  for (const p of data as any[]) {
    const n = `país ${p?.iso}`;
    if (!/^[a-z]{2}$/.test(p?.iso ?? "")) errores.push(`${n}: iso inválido`);
    else if (isos.has(p.iso)) errores.push(`${n}: iso duplicado`);
    else isos.add(p.iso);
    if (!esTexto(p?.nombre)) errores.push(`${n}: falta nombre`);
    if (!esCaja(p?.encuadre)) errores.push(`${n}: encuadre inválido`);
    const ids = new Set<string>();
    for (const r of p?.regiones ?? []) {
      if (!esTexto(r?.id) || ids.has(r.id)) errores.push(`${n}: región sin id o repetida`);
      ids.add(r?.id);
      if (!TIPOS_REGION.includes(r?.tipo)) errores.push(`${n}: tipo de región inválido en ${r?.id}`);
      for (const c of ["nombre", "controla", "resumen"]) if (!esTexto(r?.[c])) errores.push(`${n}: falta ${c} en ${r?.id}`);
      if (!esCaja(r?.encuadre)) errores.push(`${n}: ${r?.id} sin geometría`);
      if (!(r?.fuentes ?? []).every(esFuente)) errores.push(`${n}: fuente inválida en ${r?.id}`);
    }
    const g = p?.gobierno;
    if (g === null) continue;
    if (!esTexto(g?.sistema) || !esTexto(g?.resumen)) errores.push(`${n}: gobierno sin sistema o resumen`);
    if (!Array.isArray(g?.lideres) || !g.lideres.length) errores.push(`${n}: gobierno sin líderes`);
    for (const c of [...(g?.lideres ?? []), ...(g?.ministros ?? [])]) {
      if (!esTexto(c?.cargo) || !esTexto(c?.nombre)) errores.push(`${n}: cargo sin nombre`);
      if (c?.desde !== undefined && !/^\d{4}(-\d{2}(-\d{2})?)?$/.test(c.desde)) errores.push(`${n}: fecha inválida de ${c?.nombre}`);
      if (c?.wiki !== undefined && !/^[a-z]{2}:.+/.test(c.wiki)) errores.push(`${n}: wiki inválido de ${c?.nombre}`);
      if (c?.foto !== undefined && !/^https:\/\/(upload|thumb)\.wikimedia\.org\/[^?]+$/.test(c.foto)) errores.push(`${n}: foto inválida de ${c?.nombre}`);
    }
    if (!(g?.fuentes ?? []).every(esFuente)) errores.push(`${n}: fuente de gobierno inválida`);
    if (!FECHA.test(g?.actualizado ?? "")) errores.push(`${n}: actualizado no es YYYY-MM-DD`);
  }
  return errores;
}
