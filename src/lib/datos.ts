const BASE = import.meta.env.BASE_URL;

/** JSON de data/, o null si no se ha podido cargar (sin red, 404 o respuesta a medias). */
export async function cargar<T>(ruta: string): Promise<T | null> {
  try {
    const r = await fetch(`${BASE}data/${ruta}`, { cache: "no-cache" });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

/** Como `pedir`, pero cada ruta se descarga una vez. Los fallos no se guardan: al volver a abrirla se reintenta. */
export function conMemoria<T>(pedir: (clave: string) => Promise<T | null>): (clave: string) => Promise<T | null> {
  const guardadas = new Map<string, Promise<T | null>>();
  return (clave) => {
    let p = guardadas.get(clave);
    if (!p) {
      p = pedir(clave);
      guardadas.set(clave, p);
      void p.then((v) => {
        if (v === null) guardadas.delete(clave);
      });
    }
    return p;
  };
}
