// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import type { CiudadFrente, Frente, PasoFrente } from "../src/types";
import { seccionFrente, variacion } from "../src/ui/frente";

const leer = <T>(f: string) => JSON.parse(readFileSync(`public/data/frente/${f}`, "utf8")) as T;
const frente = leer<Frente>("ucrania.json");
const pasos = leer<{ pasos: PasoFrente[] }>("ucrania-historia.json").pasos;
afterEach(() => vi.useRealTimers());

describe("datos del frente de Ucrania", () => {
  it("las cifras son verosímiles y la última de la historia es la de hoy", () => {
    expect(frente.pct).toBeGreaterThan(5);
    expect(frente.pct).toBeLessThan(40);
    expect(pasos.at(-1)!.km2).toBe(frente.km2);
    expect(pasos.at(-1)!.fecha).toBe(frente.actualizado.slice(0, 10));
  });
  it("la historia tiene todos los meses, en orden y sin saltos imposibles", () => {
    const dias1 = pasos.filter((p) => p.fecha.endsWith("-01"));
    for (let i = 1; i < dias1.length; i++) {
      const [a, b] = [dias1[i - 1], dias1[i]].map((p) => Number(p.fecha.slice(0, 4)) * 12 + Number(p.fecha.slice(5, 7)));
      expect(b - a, dias1[i].fecha).toBe(1);
    }
    // El mayor cambio real en un mes fue la contraofensiva de Járkov (unos 10.500 km²): más es un mapa mal leído.
    for (let i = 1; i < pasos.length; i++) expect(Math.abs(pasos[i].km2 - pasos[i - 1].km2), pasos[i].fecha).toBeLessThan(12_000);
  });
  it("cada ciudad tiene un estado coherente con su distancia y los rumbos son grados", () => {
    expect(frente.ciudades.length).toBeGreaterThan(30);
    for (const c of frente.ciudades) expect(c.estado === "ocupada", c.nombre).toBe(c.km === undefined);
    for (const a of frente.ataques) expect(a.rumbo >= 0 && a.rumbo < 360).toBe(true);
  });
});

describe("sección del frente", () => {
  const ciudad = (km: number, km_30: number): CiudadFrente => ({ nombre: "X", oblast: "O", lon: 0, lat: 0, estado: "ucrania", km, km_30 });
  it("dice si el frente se acerca o se aleja, y calla si no cambia", () => {
    expect(variacion(ciudad(10, 12.5))).toBe("2,5 km más cerca que hace 30 días");
    expect(variacion(ciudad(12.5, 10))).toContain("más lejos");
    expect(variacion(ciudad(10, 10))).toBe("");
  });
  it("mover la fecha enseña ese mapa y volver a hoy lo quita", () => {
    const vistos: (string | null)[] = [];
    const s = seccionFrente(frente, { onCiudad: () => {}, onPaso: (p) => vistos.push(p?.fecha ?? null) });
    s.ponerHistoria(pasos);
    const barra = s.nodo.querySelector<HTMLInputElement>(".historia-barra")!;
    barra.value = "0";
    barra.dispatchEvent(new Event("input"));
    expect(s.nodo.querySelector(".historia-dato")!.textContent).toContain("1 de mayo de 2022");
    s.nodo.querySelector<HTMLButtonElement>(".historia-botones button:last-child")!.click();
    expect(vistos).toEqual(["2022-05-01", null]);
  });
  it("la reproducción llega a hoy y se detiene sola; cerrar el panel la para", () => {
    vi.useFakeTimers();
    const vistos: (string | null)[] = [];
    const s = seccionFrente(frente, { onCiudad: () => {}, onPaso: (p) => vistos.push(p?.fecha ?? null) });
    s.ponerHistoria(pasos.slice(0, 4));
    const ver = s.nodo.querySelector<HTMLButtonElement>(".historia-botones button")!;
    ver.click();
    vi.advanceTimersByTime(10_000);
    expect(vistos).toHaveLength(4);
    expect(vistos.at(-1)).toBeNull();
    expect(ver.textContent).toBe("Reproducir");
    ver.click();
    s.parar();
    vi.advanceTimersByTime(10_000);
    expect(vistos).toHaveLength(5);
  });
  it("sin historia lo dice, y el resto sigue", () => {
    const s = seccionFrente(frente, { onCiudad: () => {}, onPaso: () => {} });
    s.ponerHistoria(null);
    expect(s.nodo.textContent).toContain("No se han podido cargar los mapas");
    expect(s.nodo.querySelectorAll(".ciudad").length).toBeGreaterThan(30);
  });
});
