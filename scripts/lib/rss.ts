import type { Noticia } from "../../src/types";
import { dominio, dominioEn } from "./titulos";

/** Una entrada de un canal RSS, RDF o Atom. */
export interface Entrada {
  titulo: string;
  url: string;
  /** ISO. */
  fecha: string;
  /** Resumen sin HTML ("" si no tiene). */
  texto: string;
}

const MAX = 20;
const VENTANA_MS = 7 * 24 * 3600_000;

const NOMBRADAS: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—",
  lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", laquo: "«", raquo: "»", iexcl: "¡", iquest: "¿",
  aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú", ntilde: "ñ", uuml: "ü",
  Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú", Ntilde: "Ñ", Uuml: "Ü", ccedil: "ç",
};

function entidades(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (todo, e: string) => {
    if (e[0] === "#") {
      const cp = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : "";
    }
    return NOMBRADAS[e] ?? todo;
  });
}

/** Texto plano de un campo: sin CDATA, entidades ni etiquetas HTML (aunque vengan escapadas). */
function plano(s: string): string {
  const sinCdata = s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  const sinEtiquetas = (t: string) => t.replace(/<[^>]*>/g, " ");
  return entidades(sinEtiquetas(entidades(sinEtiquetas(sinCdata))))
    .replace(/\s+/g, " ")
    .trim();
}

/** Contenido de la primera etiqueta `nombre` (admite prefijo de espacio de nombres en el nombre dado). */
function campo(bloque: string, ...nombres: string[]): string | null {
  for (const nombre of nombres) {
    const m = bloque.match(new RegExp(`<${nombre}(?:\\s[^>]*)?>([\\s\\S]*?)</${nombre}>`, "i"));
    if (m) return m[1];
  }
  return null;
}

function enlace(bloque: string): string {
  const original = campo(bloque, "feedburner:origLink");
  if (original) return plano(original);
  const texto = campo(bloque, "link");
  if (texto && plano(texto)) return plano(texto);
  // Atom: <link href="..."/>, mejor el rel="alternate" (o sin rel).
  const enlaces = [...bloque.matchAll(/<link\b([^>]*?)\/?>/gi)].map((m) => m[1]);
  const alt = enlaces.find((a) => !/\brel=/.test(a) || /\brel=["']alternate["']/.test(a));
  const href = alt?.match(/\bhref=["']([^"']+)["']/);
  if (href) return entidades(href[1]).trim();
  const guid = bloque.match(/<guid\b(?![^>]*isPermaLink=["']false["'])[^>]*>([\s\S]*?)<\/guid>/i);
  return guid ? plano(guid[1]) : "";
}

const MESES_IT: Record<string, string> = { gen: "Jan", mag: "May", giu: "Jun", lug: "Jul", ago: "Aug", set: "Sep", ott: "Oct", dic: "Dec" };

/** Fecha de una entrada (ms), o NaN. Además del formato del estándar, los de algunos canales que no lo siguen. */
function fechaDe(cuando: string, url: string): number {
  if (!cuando) {
    // Le Parisien no da fechas, pero acaba sus enlaces en «-31-12-2026-<id>»: el mediodía de ese día.
    const m = url.match(/-(0[1-9]|[12]\d|3[01])-(0[1-9]|1[0-2])-(20\d\d)-/);
    return m ? Date.UTC(+m[3], +m[2] - 1, +m[1], 12) : NaN;
  }
  // «16 December 2026 - 19:00» y «ven, 01 gen 2027 10:06:42 +0100».
  return (
    Date.parse(cuando) ||
    Date.parse(cuando.replace(/\s+-\s+/, " ")) ||
    Date.parse(cuando.replace(/^\p{L}+,\s*/u, "").replace(/\p{L}{3}/u, (m) => MESES_IT[m.toLowerCase()] ?? m))
  );
}

export function leerCanal(xml: string): Entrada[] {
  const out: Entrada[] = [];
  for (const m of xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const b = m[2];
    const titulo = plano(campo(b, "title") ?? "");
    const url = enlace(b);
    const cuando = plano(campo(b, "pubDate", "dc:date", "published", "updated") ?? "");
    const t = fechaDe(cuando, url);
    if (!titulo || !/^https?:\/\//i.test(url) || Number.isNaN(t)) continue;
    out.push({ titulo, url, fecha: new Date(t).toISOString(), texto: plano(campo(b, "description", "summary", "content") ?? "") });
  }
  return out;
}

/** Minúsculas y sin tildes, para comparar. */
const doblar = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Grupos de la consulta (la sintaxis de búsqueda de GDELT): cada grupo es una lista de
 * alternativas unidas por OR; tiene que cumplirse un término de cada grupo.
 */
function grupos(terminos: string): string[][] {
  const out: string[][] = [];
  const palabras = (s: string) => [...s.matchAll(/"([^"]+)"|(\S+)/g)].map((m) => m[1] ?? m[2]).filter((p) => p !== "OR");
  for (const m of terminos.matchAll(/\(([^()]*)\)|"([^"]+)"|(\S+)/g)) {
    if (m[1] !== undefined) out.push(palabras(m[1]));
    else out.push([m[2] ?? m[3]]);
  }
  return out.filter((g) => g.length > 0);
}

const cacheRegex = new Map<string, RegExp[]>();

/**
 * ¿El texto cumple la consulta? Palabras completas, sin distinguir mayúsculas ni tildes, con plural opcional.
 * Con `titular`, el primer grupo (el lugar) tiene que estar en él: un resumen largo nombra de pasada otros países.
 */
export function coincide(terminos: string, texto: string, titular?: string): boolean {
  let rs = cacheRegex.get(terminos);
  if (!rs) {
    rs = grupos(terminos).map(
      (g) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${g.map((t) => escapar(doblar(t))).join("|")})(?:s|es)?(?![\\p{L}\\p{N}])`, "u"),
    );
    cacheRegex.set(terminos, rs);
  }
  const t = doblar(texto);
  return rs.length > 0 && rs.every((r) => r.test(t)) && (titular === undefined || rs[0].test(doblar(titular)));
}

/** Idiomas en los que «Roma» es el pueblo gitano y la ciudad se llama de otra forma (Rome, Rom). */
const ROMA_ES_PUEBLO = new Set<string | undefined>(["en", "de", "nl", "sv", "da", "no"]);

/** Titular sin las palabras que se confunden con un lugar: «Roma girl» en inglés, «tampoco irán» en español. */
export function sinHomonimos(titulo: string, idioma: string | undefined): string {
  if (ROMA_ES_PUEBLO.has(idioma)) return titulo.replace(/(?<!\p{L})Roma(?!\p{L})/gu, " ");
  if (idioma === "es" || idioma === "pt") return titulo.replace(/(?<!\p{L})(?:irán|irão)(?!\p{L})/gu, " ");
  return titulo;
}

/** ¿Sigue el titular nombrando el lugar (primer grupo) sin sus homónimos? Solo se mira si tenía alguno. */
function conservaLugar(terminos: string, n: Pick<Noticia, "titulo" | "idioma">): boolean {
  const limpio = sinHomonimos(n.titulo, n.idioma);
  const lugar = terminos.match(/^\s*\([^()]*\)/)?.[0] ?? terminos;
  return limpio === n.titulo || coincide(lugar, limpio);
}

/** Entrada con los datos de su canal. */
export type EntradaDeCanal = Entrada & {
  idioma: Noticia["idioma"];
  /** Lo que el canal da por sabido, p. ej. el país de un medio local, que no lo nombra en sus titulares. */
  contexto?: string;
};

/** Cuánto del resumen se mira: algunos canales meten media noticia, que nombra de pasada otros países. */
const RESUMEN = 300;

const textoDe = (e: EntradaDeCanal) => `${e.contexto ?? ""} ${sinHomonimos(e.titulo, e.idioma)} ${e.texto.slice(0, RESUMEN)}`;
const titularDe = (e: EntradaDeCanal) => `${e.contexto ?? ""} ${sinHomonimos(e.titulo, e.idioma)}`;

function normalizar(titulo: string): string {
  return doblar(titulo).replace(/\s+/g, " ").trim();
}

/**
 * Noticias de un conflicto: las entradas que cumplen sus términos y son de medios permitidos,
 * sumadas a las ya publicadas, sin repetidas, de los últimos 7 días. El español va primero; después, el resto de idiomas por fecha.
 */
export function noticiasDe(
  entradas: readonly EntradaDeCanal[],
  terminos: string,
  permitidos: readonly string[],
  previas: readonly Noticia[],
  now: Date,
): Noticia[] {
  const ahora = now.toISOString();
  const nuevas: Noticia[] = entradas
    .filter((e) => dominioEn(e.url, permitidos) && coincide(terminos, textoDe(e), titularDe(e)))
    .map((e) => ({ titulo: e.titulo, medio: dominio(e.url), fecha: e.fecha > ahora ? ahora : e.fecha, idioma: e.idioma, url: e.url }));
  const desde = now.getTime() - VENTANA_MS;
  const urls = new Set<string>();
  const titulos = new Set<string>();
  const out: Noticia[] = [];
  // Las nuevas primero: si una ya publicada vuelve a salir, gana la versión del canal.
  for (const n of [...nuevas, ...previas.filter((p) => conservaLugar(terminos, p))]) {
    const clave = normalizar(n.titulo);
    if (Date.parse(n.fecha) < desde || !dominioEn(n.url, permitidos) || urls.has(n.url) || titulos.has(clave)) continue;
    urls.add(n.url);
    titulos.add(clave);
    out.push(n);
  }
  const rango = (n: Noticia) => (n.idioma === "es" ? 0 : 1);
  out.sort((a, b) => rango(a) - rango(b) || Date.parse(b.fecha) - Date.parse(a.fecha));
  return out.slice(0, MAX);
}
