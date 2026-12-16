/** Dominio de una URL sin "www." ("" si no es una URL). */
export function dominio(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

/** ¿El dominio de la URL es alguno de la lista o un subdominio suyo? */
export function dominioEn(url: string, lista: readonly string[]): boolean {
  const d = dominio(url);
  return d !== "" && lista.some((x) => d === x || d.endsWith(`.${x}`));
}

/**
 * Titular aproximado a partir de la URL de la noticia ("/israeli-strike-kills-five-123.html"
 * → "Israeli strike kills five"). GDELT no da el titular de los eventos. null si la URL no
 * tiene un tramo legible de al menos tres palabras.
 */
export function tituloDesdeUrl(url: string): string | null {
  let ruta: string;
  try {
    ruta = decodeURIComponent(new URL(url).pathname);
  } catch {
    return null;
  }
  let mejor: string[] = [];
  for (const tramo of ruta.split("/")) {
    const palabras = tramo
      .replace(/\.(html?|php|aspx?|cms|shtml)$/i, "")
      .split(/[-_+]+/)
      .filter((p) => /^\p{L}[\p{L}'’]*$/u.test(p));
    if (palabras.length > mejor.length) mejor = palabras;
  }
  if (mejor.length < 3) return null;
  const texto = mejor.join(" ").toLowerCase().slice(0, 140);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

const SECCION_DEPORTES = /^(sports?|deportes?|esports?|futbol|f[uú]tbol|football|soccer|calcio|nba|nfl|mlb|nhl|cricket|rugby|tennis|tenis|golf|boxing|boxeo|ufc|mma|motorsports?|motor|f1|formula-?1|cycling|ciclismo|athletics|olympics)$/i;
const PALABRAS_DEPORTES =
  /(^|[-_])(liverpool|man-united|manchester-united|manchester-city|real-madrid|atletico|barca|transfer|premier-league|la-liga|laliga|champions-league|europa-league|serie-a|bundesliga|ligue-1|world-cup|fifa|uefa|match-report|vs|playoffs?|quarterback|striker|midfielder)([-_]|$)/i;

/** ¿La URL es de una sección o noticia de deportes? GDELT confunde «ataque» o «derrota» deportivos con violencia. */
export function esDeportes(url: string): boolean {
  let ruta: string;
  try {
    ruta = new URL(url).pathname;
  } catch {
    return false;
  }
  const tramos = ruta.split("/").filter(Boolean);
  return tramos.some((t) => SECCION_DEPORTES.test(t) || PALABRAS_DEPORTES.test(t.replace(/\.\w+$/, "")));
}
