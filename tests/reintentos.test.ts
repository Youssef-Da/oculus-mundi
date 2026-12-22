import { describe, expect, it } from "vitest";
import { ErrorHttp, NoExiste, conReintentos, esPasajero, esperaPedida } from "../scripts/lib/reintentos";

describe("conReintentos", () => {
  const con = (fallos: unknown[]) => {
    const pausas: number[] = [];
    let i = 0;
    const p = conReintentos(
      async () => {
        if (i < fallos.length) throw fallos[i++];
        return "bien";
      },
      { esperas: [10, 20], esperar: async (ms) => void pausas.push(ms) },
    );
    return { p, pausas };
  };
  it("repite los fallos pasajeros con las esperas indicadas", async () => {
    const { p, pausas } = con([new ErrorHttp("x", 503), new Error("red")]);
    expect(await p).toBe("bien");
    expect(pausas).toEqual([10, 20]);
  });
  it("respeta Retry-After si pide más", async () => {
    const { p, pausas } = con([new ErrorHttp("x", 429, 5000)]);
    await p;
    expect(pausas).toEqual([5000]);
  });
  it("se rinde con el último error", async () => {
    await expect(con([new Error("1"), new Error("2"), new Error("3")]).p).rejects.toThrow("3");
  });
  it("no repite un 404 ni un 403", async () => {
    for (const e of [new NoExiste("404"), new ErrorHttp("403", 403)]) {
      const { p, pausas } = con([e]);
      await expect(p).rejects.toBe(e);
      expect(pausas).toEqual([]);
    }
  });
});

it("esPasajero y esperaPedida", () => {
  expect([500, 503, 429, 408, 400, 403].map((s) => esPasajero(new ErrorHttp("", s)))).toEqual([true, true, true, true, false, false]);
  expect(esperaPedida("30")).toBe(30_000);
  expect(esperaPedida("Wed, 16 Dec 2026 12:00:10 GMT", Date.UTC(2026, 11, 16, 12))).toBe(10_000);
  expect(esperaPedida(null)).toBeNull();
  expect(esperaPedida("nada")).toBeNull();
});
