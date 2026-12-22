import { describe, expect, it } from "vitest";
import { informeFallido, pedir } from "../scripts/comprobar-gobiernos";

const servidor = (...estados: number[]) => {
  const pausas: number[] = [];
  let i = 0;
  const f = (async () => new Response('{"a":1}', { status: estados[Math.min(i++, estados.length - 1)] })) as unknown as typeof fetch;
  return { pausas, llamadas: () => i, p: pedir("https://servicio.test/x", undefined, f, async (ms) => void pausas.push(ms)) };
};

describe("pedir", () => {
  it("repite un 403 una sola vez, tras una pausa larga", async () => {
    const bien = servidor(403, 200);
    expect(await bien.p).toEqual({ a: 1 });
    expect(bien.pausas).toContain(90_000);
    const mal = servidor(403);
    await expect(mal.p).rejects.toThrow(/servicio\.test → HTTP 403/);
    expect(mal.llamadas()).toBe(2);
  });
  it("reintenta los 5xx", async () => {
    const s = servidor(502, 503, 200);
    expect(await s.p).toEqual({ a: 1 });
    expect(s.llamadas()).toBe(3);
  });
});

it("un fallo del servicio no se confunde con «sin avisos»", () => {
  const t = informeFallido(new Error("HTTP 403"));
  expect(t.split("\n")[0]).toBe("NO COMPROBADO");
  expect(t).toContain("HTTP 403");
});
