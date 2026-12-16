// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { fichaPunto } from "../src/ui/hojas";
import type { Evento } from "../src/types";

const now = new Date("2026-12-16T13:30:00Z");
const ev = (o: Partial<Evento>): Evento => ({
  id: "x", fecha: "2026-12-16T13:00:00.000Z", lat: 31.42, lon: 34.33, cat: "combate", codigo: "190", pais: "ps",
  lugar: "Gaza, Gaza Strip", titulo: null, url: "https://e.org/1", n: 1, conflicto: "palestina", ...o,
});

describe("fichaPunto", () => {
  it("lista todos los grupos del lugar y abre el elegido", () => {
    const elegidos: string[] = [];
    const evs = [ev({ id: "a", cat: "masacre", n: 3 }), ev({ id: "b", cat: "combate", titulo: "<img src=x onerror=alert(1)>" })];
    const f = fichaPunto(evs, now, (e) => elegidos.push(e.id));
    expect(f.textContent).toContain("4 eventos en este lugar");
    const botones = f.querySelectorAll("button");
    expect(botones).toHaveLength(2);
    expect(f.querySelector("img[src=x]")).toBeNull();
    botones[1].click();
    expect(elegidos).toEqual(["b"]);
  });
});
