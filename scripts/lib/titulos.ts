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
