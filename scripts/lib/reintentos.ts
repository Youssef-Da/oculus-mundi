/** El recurso no existe (HTTP 404): no es un fallo pasajero y no se reintenta. */
export class NoExiste extends Error {}

/** Respuesta con error HTTP. `esperaMs` es lo que pide el servidor en `Retry-After`, si lo dice. */
export class ErrorHttp extends Error {
  constructor(
    mensaje: string,
    readonly estado: number,
    readonly esperaMs: number | null = null,
  ) {
    super(mensaje);
  }
}

/** Esperas entre intentos: en total casi dos minutos, más que un corte normal de GitHub Pages. */
export const ESPERAS = [2_000, 5_000, 15_000, 30_000, 60_000];
const ESPERA_MAX = 120_000;

export type Esperar = (ms: number) => Promise<void>;
export const dormir: Esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** `Retry-After` en segundos o como fecha → milisegundos. */
export function esperaPedida(cabecera: string | null, ahora = Date.now()): number | null {
  if (!cabecera) return null;
  const ms = /^\d+$/.test(cabecera.trim()) ? Number(cabecera) * 1000 : Date.parse(cabecera) - ahora;
  return Number.isFinite(ms) && ms >= 0 ? ms : null;
}

/** ¿Merece la pena repetir? Sí con 408, 429, 5xx, cortes de red y respuestas a medias; no con el resto de errores 4xx. */
export function esPasajero(e: unknown): boolean {
  if (e instanceof NoExiste) return false;
  if (e instanceof ErrorHttp) return e.estado >= 500 || e.estado === 429 || e.estado === 408;
  return true;
}

/** Repite `f` mientras el fallo sea pasajero; si se agotan los intentos, lanza el último error. */
export async function conReintentos<T>(
  f: () => Promise<T>,
  { esperas = ESPERAS, esperar = dormir, alFallar = () => {} }: { esperas?: number[]; esperar?: Esperar; alFallar?: (e: unknown, ms: number) => void } = {},
): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await f();
    } catch (e) {
      if (i >= esperas.length || !esPasajero(e)) throw e;
      const pedida = e instanceof ErrorHttp ? (e.esperaMs ?? 0) : 0;
      const ms = Math.min(Math.max(esperas[i], pedida), ESPERA_MAX);
      alFallar(e, ms);
      await esperar(ms);
    }
  }
}
