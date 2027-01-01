import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { brotliDecompressSync, gunzipSync, inflateSync } from "node:zlib";

/** Descomprime el cuerpo. Algunos servidores (news.un.org) mandan gzip sin que se pida y hasta sin anunciarlo: se mira la firma. */
function descomprimir(b: Buffer, codificacion: string | undefined): Buffer {
  if (b[0] === 0x1f && b[1] === 0x8b) return gunzipSync(b);
  if (codificacion === "br") return brotliDecompressSync(b);
  if (codificacion === "deflate") return inflateSync(b);
  return b;
}

/** Pasa a UTF-8 un texto en otra codificación, según la cabecera o la declaración XML (Response.text() siempre supone UTF-8). */
function aUtf8(b: Buffer, tipo: string | undefined): Buffer {
  const juego =
    tipo?.match(/charset=["']?([\w-]+)/i)?.[1] ?? b.subarray(0, 200).toString("latin1").match(/^\s*<\?xml[^>]*encoding=["']([\w-]+)["']/i)?.[1];
  if (!juego || /^utf-?8$/i.test(juego)) return b;
  try {
    return Buffer.from(new TextDecoder(juego).decode(b), "utf8");
  } catch {
    return b; // Codificación desconocida: tal cual.
  }
}

/**
 * `fetch` mínimo sobre node:http(s). El `fetch` integrado (undici) agota el tiempo de
 * conexión con api.gdeltproject.org en algunas redes, mientras que node:https conecta bien.
 */
export function httpFetch(input: RequestInfo | URL, init?: RequestInit, saltos = 5): Promise<Response> {
  const url = new URL(String(input));
  const request = url.protocol === "https:" ? httpsRequest : httpRequest;
  return new Promise((resolve, reject) => {
    const req = request(url, { headers: { "user-agent": "oculus-mundi", accept: "*/*" }, signal: init?.signal ?? undefined }, (res) => {
      const estado = res.statusCode ?? 0;
      if (estado >= 300 && estado < 400 && res.headers.location && saltos > 0) {
        res.resume();
        resolve(httpFetch(new URL(res.headers.location, url), init, saltos - 1));
        return;
      }
      const reintento = res.headers["retry-after"];
      const trozos: Buffer[] = [];
      res.on("data", (t: Buffer) => trozos.push(t));
      res.on("end", () => {
        // 204, 205 y 304 no admiten cuerpo: con uno, Response lanza fuera de la promesa y tumba el proceso.
        try {
          const cuerpo = [204, 205, 304].includes(estado)
            ? null
            : new Uint8Array(aUtf8(descomprimir(Buffer.concat(trozos), res.headers["content-encoding"]), res.headers["content-type"]));
          resolve(new Response(cuerpo, { status: estado, headers: reintento ? { "retry-after": reintento } : {} }));
        } catch (e) {
          reject(e);
        }
      });
      res.on("error", reject);
    });
    req.on("error", reject);
    req.end();
  });
}
