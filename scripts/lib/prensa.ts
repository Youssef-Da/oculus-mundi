import { createHash } from "node:crypto";
import type { Categoria, Conflicto, Evento } from "../../src/types";
import { categoriaDePrensa, segunPais } from "./clasificar";
import { buscadorDeConflicto } from "./paises";
import { type EntradaDeCanal, coincide, sinHomonimos } from "./rss";

/**
 * Noticias de prensa en el mapa.
 *
 * Los eventos de GDELT se quedan cortos fuera de las guerras: una jornada de protestas en toda Francia sale como dos
 * puntos, y un ciberataque o un caso de corrupción no salen. Aquí cada titular de los medios de confianza que trate de
 * algo del radar (protestas, disturbios, ciberataques, política y justicia, violencia con contexto) se convierte en un
 * evento con el lugar que nombra: una ciudad o una región del nomenclátor (scripts/data/lugares.json) o, si solo
 * nombra el país, su capital, con el país como lugar. Cada noticia es un evento propio (código «prensa»).
 */

interface LugarJson {
  nombre: string;
  lat: number;
  lon: number;
  pais: string;
  n: string[];
}

export interface Nomenclator {
  lugares: LugarJson[];
  regiones: LugarJson[];
  capitales: Record<string, { nombre: string; lat: number; lon: number }>;
}

export interface Ubicacion {
  lat: number;
  lon: number;
  pais: string;
  /** Para mostrar: «Marsella, Francia», o solo «Francia» si la noticia no dice dónde. */
  lugar: string;
}

const MAX_PALABRAS = 4;

/**
 * Nombres compuestos que llevan dentro el de un lugar sin serlo: apellidos («Álvarez de Toledo»), continentes («América
 * Latina»), organizaciones. Se quitan antes de buscar la ciudad.
 */
const COMPUESTOS =
  /(?<!\p{L})(?:Am[eé]rica Latina|Álvarez de Toledo|González Colón|Cristóbal Colón|Juan Orlando|Manos Limpias|(?:La )?Unión Tepito|Sánchez Flores|Santa Ana y Portoviejo)(?!\p{L})/gu;

/** Índice de nombres → lugar, y búsqueda en un titular. */
export class Ubicador {
  private readonly nombres = new Map<string, LugarJson>();
  private readonly regiones = new Set<LugarJson>();
  private readonly nombrePais = new Map<string, string>();

  constructor(
    private readonly nom: Nomenclator,
    /** Términos de cada país (paises-terminos.json): el nombre en varios idiomas, gentilicios y alias. */
    private readonly terminosPais: Record<string, string>,
  ) {
    for (const l of nom.lugares) for (const n of l.n) this.nombres.set(n, l);
    // Las regiones mandan sobre las ciudades homónimas (Galicia, Gaza).
    for (const r of nom.regiones) {
      this.regiones.add(r);
      for (const n of r.n) this.nombres.set(n, r);
    }
    for (const [iso, c] of Object.entries(nom.capitales)) this.nombrePais.set(iso, c.nombre);
  }

  /**
   * Lugar con nombre del titular: la primera ciudad que nombra (la secuencia de palabras más larga gana) o, si no nombra
   * ninguna, la primera región («Puigdemont, en su regreso a Girona» es Girona, no Cataluña).
   */
  lugarEn(titular: string): LugarJson | null {
    // Palabras con mayúsculas y tildes tal cual; fuera elisiones (l'Essonne, d'Ajaccio) y signos.
    const palabras = titular
      .split(/[\s"“”«»()[\]:;,!?¿¡|/]+/u)
      .map((p) => p.replace(/^(?:[lLdD]|qu)['’]/u, "").replace(/[.'’]+$/u, ""))
      .filter(Boolean);
    let region: LugarJson | null = null;
    for (let i = 0; i < palabras.length; i++) {
      for (let k = Math.min(MAX_PALABRAS, palabras.length - i); k >= 1; k--) {
        const l = this.nombres.get(palabras.slice(i, i + k).join(" "));
        if (!l) continue;
        if (!this.regiones.has(l)) return l;
        region ??= l;
        break;
      }
    }
    return region;
  }

  /** País que nombra el texto (por sus términos), o null. Si nombra varios, el primero que aparece. */
  paisEn(texto: string): string | null {
    let mejor: { iso: string; pos: number } | null = null;
    for (const [iso, terminos] of Object.entries(this.terminosPais)) {
      if (!coincide(terminos, texto)) continue;
      const pos = posicion(terminos, texto);
      if (!mejor || pos < mejor.pos) mejor = { iso, pos };
    }
    return mejor?.iso ?? null;
  }

  ubicar(e: Pick<EntradaDeCanal, "titulo" | "contexto"> & { idioma?: EntradaDeCanal["idioma"] }): Ubicacion | null {
    const titulo = sinHomonimos(e.titulo, e.idioma);
    const l = this.lugarEn(titulo.replace(COMPUESTOS, " "));
    if (l) {
      const pais = this.nombrePais.get(l.pais);
      // Las regiones, con su nombre en español; las ciudades, como las nombra el titular (Marsella, Marseille).
      const enTitular = l.n.filter((n) => e.titulo.includes(n)).sort((a, b) => b.length - a.length)[0];
      const nombre = this.regiones.has(l) ? l.nombre : (enTitular ?? l.nombre);
      return { lat: l.lat, lon: l.lon, pais: l.pais, lugar: pais && pais !== nombre ? `${nombre}, ${pais}` : nombre };
    }
    const iso = this.paisEn(titulo) ?? (e.contexto ? this.paisEn(e.contexto) : null);
    const cap = iso ? this.nom.capitales[iso] : undefined;
    return iso && cap ? { lat: cap.lat, lon: cap.lon, pais: iso, lugar: cap.nombre } : null;
  }
}

const doblar = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Posición en el texto del primer término del grupo de lugar que aparece. */
function posicion(terminos: string, texto: string): number {
  const t = doblar(texto);
  let min = Infinity;
  for (const m of terminos.matchAll(/"([^"]+)"|([^\s()"]+)/g)) {
    const w = m[1] ?? m[2];
    if (w === "OR") continue;
    const i = t.search(new RegExp(`(?<![\\p{L}\\p{N}])${doblar(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "u"));
    if (i >= 0 && i < min) min = i;
  }
  return min;
}

const VIOLENTAS = new Set<Categoria>(["masacre", "aereo", "explosion", "combate", "ataque", "detencion", "disturbios"]);

/** El evento se une a un conflicto si es una guerra, o un foco de crimen y el hecho es violento. */
const seUne = (c: Conflicto | undefined, cat: Categoria): string | null => (c && (c.tipo === "guerra" || VIOLENTAS.has(cat)) ? c.id : null);

/**
 * Eventos de prensa de las entradas (ya filtradas por medio y fecha): un evento por noticia con lugar y categoría.
 * Las noticias repetidas (mismo titular) cuentan una vez.
 */
export function eventosDePrensa(entradas: readonly EntradaDeCanal[], ubicador: Ubicador, conflictos: Conflicto[], now: Date): Evento[] {
  const conflictoDe = buscadorDeConflicto(conflictos);
  const vistos = new Set<string>();
  const out: Evento[] = [];
  const ahora = now.toISOString();
  for (const e of entradas) {
    const clave = doblar(e.titulo).replace(/\W+/g, " ").trim();
    if (vistos.has(clave) || vistos.has(e.url)) continue;
    const u = ubicador.ubicar(e);
    if (!u) continue;
    const c = conflictoDe(u.lat, u.lon, u.pais);
    const clase = categoriaDePrensa(e.titulo, c?.tipo === "guerra");
    if (!clase) continue;
    const cat = segunPais(clase, u.pais);
    vistos.add(clave);
    vistos.add(e.url);
    out.push({
      id: `prensa:${createHash("sha1").update(e.url).digest("hex").slice(0, 12)}`,
      fecha: e.fecha > ahora ? ahora : e.fecha,
      lat: u.lat,
      lon: u.lon,
      cat,
      codigo: "prensa",
      pais: u.pais,
      lugar: u.lugar,
      titulo: e.titulo,
      url: e.url,
      n: 1,
      conflicto: seUne(c, cat),
    });
  }
  return out;
}

export const esDePrensa = (e: Pick<Evento, "codigo">) => e.codigo === "prensa";

/**
 * Revisa las noticias de prensa ya publicadas con el nomenclátor y las reglas de ahora: las que se ubicaron en un lugar que
 * ya no está («Ataque, Yemen») se vuelven a ubicar o se retiran. Las que se ubicaron solo por el contexto del canal, que
 * aquí no se conoce, se quedan como estaban.
 */
export function repasarPrensa(evs: readonly Evento[], ubicador: Ubicador, conflictos: Conflicto[]): Evento[] {
  const conflictoDe = buscadorDeConflicto(conflictos);
  const out: Evento[] = [];
  for (const e of evs) {
    if (!esDePrensa(e) || !e.titulo) {
      out.push(e);
      continue;
    }
    const u = ubicador.ubicar({ titulo: e.titulo });
    if (!u && e.lugar.includes(",")) continue;
    const sitio = u ?? e;
    const c = conflictoDe(sitio.lat, sitio.lon, sitio.pais);
    const clase = categoriaDePrensa(e.titulo, c?.tipo === "guerra");
    if (!clase) continue;
    const cat = segunPais(clase, sitio.pais);
    out.push({ ...e, lat: sitio.lat, lon: sitio.lon, pais: sitio.pais, lugar: sitio.lugar, cat, conflicto: seUne(c, cat) });
  }
  return out;
}
