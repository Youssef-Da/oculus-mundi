/** Crea un elemento con clase y texto. El texto nunca se interpreta como HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  clase?: string,
  texto?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

/** Enlace externo seguro: solo http(s). Devuelve un <span> si la URL no es válida. */
export function enlace(url: string, texto: string, clase?: string): HTMLElement {
  let valida = false;
  try {
    valida = ["http:", "https:"].includes(new URL(url).protocol);
  } catch {
    valida = false;
  }
  if (!valida) return el("span", clase, texto);
  const a = el("a", clase, texto);
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}
