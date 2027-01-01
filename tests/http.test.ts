import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { httpFetch } from "../scripts/lib/http";

let server: Server;
let base: string;
beforeAll(async () => {
  server = createServer((req, res) => {
    if (req.url === "/redir") { res.writeHead(301, { location: "/hola" }); res.end(); return; }
    if (req.url === "/hola") { res.writeHead(200); res.end("hola"); return; }
    if (req.url === "/lento") { res.writeHead(200); res.write("a"); return; }
    if (req.url === "/vacio") { res.writeHead(204); res.end(); return; }
    if (req.url === "/ocupado") { res.writeHead(503, { "retry-after": "7" }); res.end(); return; }
    if (req.url === "/gzip") { res.writeHead(200, { "content-encoding": "gzip" }); res.end(gzipSync("São Paulo")); return; }
    if (req.url === "/gzip-callado") { res.writeHead(200); res.end(gzipSync("São Paulo")); return; }
    if (req.url === "/latin1") { res.writeHead(200, { "content-type": "text/xml" }); res.end(Buffer.from('<?xml version="1.0" encoding="ISO-8859-1"?><a>São Paulo</a>', "latin1")); return; }
    if (req.url === "/latin1-cabecera") { res.writeHead(200, { "content-type": "text/xml; charset=iso-8859-1" }); res.end(Buffer.from("<a>São Paulo</a>", "latin1")); return; }
    if (req.url === "/bin") { res.writeHead(200); res.end(Buffer.from([1, 2, 3])); return; }
    res.writeHead(404); res.end("no");
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => { server.closeAllConnections(); server.close(); });

describe("httpFetch", () => {
  it("devuelve el cuerpo y el estado", async () => {
    const r = await httpFetch(`${base}/hola`);
    expect(r.status).toBe(200);
    expect(await r.text()).toBe("hola");
  });
  it("sigue redirecciones", async () => {
    expect(await (await httpFetch(`${base}/redir`)).text()).toBe("hola");
  });
  it("devuelve binarios intactos", async () => {
    expect([...new Uint8Array(await (await httpFetch(`${base}/bin`)).arrayBuffer())]).toEqual([1, 2, 3]);
  });
  it("descomprime las respuestas en gzip, las anuncie el servidor o no (canales de la ONU)", async () => {
    expect(await (await httpFetch(`${base}/gzip`)).text()).toBe("São Paulo");
    expect(await (await httpFetch(`${base}/gzip-callado`)).text()).toBe("São Paulo");
  });
  it("respeta la codificación declarada en la cabecera o en el XML (Folha, Il Mattino)", async () => {
    expect(await (await httpFetch(`${base}/latin1`)).text()).toContain("São Paulo");
    expect(await (await httpFetch(`${base}/latin1-cabecera`)).text()).toContain("São Paulo");
  });
  it("rechaza si se agota el tiempo antes de la respuesta completa", async () => {
    await expect(
      Promise.race([
        httpFetch(`${base}/lento`, { signal: AbortSignal.timeout(300) }).then((r) => r.text()),
        new Promise((_, no) => setTimeout(() => no(new Error("colgado")), 2000)),
      ]),
    ).rejects.not.toThrow("colgado");
  }, 3000);
  it("informa de los 404 con ok = false", async () => {
    expect((await httpFetch(`${base}/x`)).ok).toBe(false);
  });
  it("una respuesta 204 no tumba el proceso", async () => {
    expect((await httpFetch(`${base}/vacio`)).status).toBe(204);
  });
  it("conserva Retry-After", async () => {
    expect((await httpFetch(`${base}/ocupado`)).headers.get("retry-after")).toBe("7");
  });
});
