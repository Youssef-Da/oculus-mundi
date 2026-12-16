import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { httpFetch } from "../scripts/lib/http";

let server: Server;
let base: string;
beforeAll(async () => {
  server = createServer((req, res) => {
    if (req.url === "/redir") { res.writeHead(301, { location: "/hola" }); res.end(); return; }
    if (req.url === "/hola") { res.writeHead(200); res.end("hola"); return; }
    if (req.url === "/bin") { res.writeHead(200); res.end(Buffer.from([1, 2, 3])); return; }
    res.writeHead(404); res.end("no");
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => server.close());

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
  it("informa de los 404 con ok = false", async () => {
    expect((await httpFetch(`${base}/x`)).ok).toBe(false);
  });
});
