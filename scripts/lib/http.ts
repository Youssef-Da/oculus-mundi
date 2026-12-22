import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";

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
        const cuerpo = [204, 205, 304].includes(estado) ? null : Buffer.concat(trozos);
        try {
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
