// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { conMemoria } from "../src/lib/datos";
import type { Conflicto, Evento, Noticia } from "../src/types";
import { cerrarMenu, marcarActividad, renderChips } from "../src/ui/barra";
import { activarBuscador, renderAlertas, renderFiltros } from "../src/ui/hojas";
import { type DatosPanel, renderPanel } from "../src/ui/panel";

const now = new Date("2026-12-16T13:30:00Z");
const conflicto = (id: string, nombre: string): Conflicto => ({
  id, nombre, paises: [nombre], centro: [0, 0], encuadre: [0, 0, 1, 1], intensidad: "alta", region: "africa", tipo: "guerra", resumen: "r",
  facciones: [], terminos: "", zonas_actualizadas: "2026-12-10", fuentes_zonas: [],
});
const nodo = <K extends keyof HTMLElementTagNameMap>(tag: K) => document.body.appendChild(document.createElement(tag));
beforeEach(() => document.body.replaceChildren());

describe("contenido de terceros", () => {
  const XSS = '<img src=x onerror="alert(1)">';
  const datos = (noticias: Noticia[] | null | undefined): DatosPanel => ({
    conflicto: conflicto("sudan", "Sudán"), zonas: null, noticias, eventos: 1, ventana: "24 h", now, onEnlace: () => {}, onClose: () => {},
  });
  it("un titular con HTML se muestra como texto y un enlace javascript: no se puede pulsar", () => {
    const p = nodo("aside");
    renderPanel(p, datos([{ titulo: XSS, medio: "m", fecha: now.toISOString(), idioma: "es", url: "javascript:alert(1)" }]));
    expect(p.querySelector(".noticia img, .noticia a")).toBeNull();
    expect(p.querySelector(".noticia-titulo")!.textContent).toBe(XSS);
  });
  it("una alerta con HTML en el lugar o el titular tampoco lo interpreta", () => {
    const n = nodo("div");
    const e: Evento = { id: "1", fecha: now.toISOString(), lat: 0, lon: 0, cat: "ataque", codigo: "", pais: null, lugar: XSS, titulo: XSS, url: "", n: 1, conflicto: null };
    renderAlertas(n, [e], now, () => {});
    expect(n.querySelector("[onerror]")).toBeNull();
  });
  it("si los eventos no se han podido cargar, no dice que no haya alertas", () => {
    const n = nodo("div");
    renderAlertas(n, null, now, () => {});
    expect(n.textContent).toContain("No se han podido cargar");
    renderAlertas(n, [], now, () => {});
    expect(n.textContent).toContain("Sin alertas graves");
  });
  it("distingue cargando, fallo de red y sin noticias", () => {
    const p = nodo("aside");
    const texto = (n: Noticia[] | null | undefined) => (renderPanel(p, datos(n)), p.textContent);
    expect(texto(undefined)).toContain("Cargando noticias");
    expect(texto(null)).toContain("No se han podido cargar");
    expect(texto([])).toContain("Sin noticias recientes");
  });
});

it("al marcar un tipo de evento con el teclado, el foco no se pierde", () => {
  const n = nodo("div");
  const pintar = (cats: Parameters<typeof renderFiltros>[1]) => renderFiltros(n, cats, new Map(), pintar);
  pintar(new Set(["ataque", "protesta"]));
  const caja = n.querySelector<HTMLInputElement>('[data-foco="protesta"]')!;
  caja.focus();
  caja.checked = false;
  caja.dispatchEvent(new Event("change"));
  expect(caja.isConnected).toBe(false);
  expect((document.activeElement as HTMLInputElement).dataset.foco).toBe("protesta");
  expect((document.activeElement as HTMLInputElement).checked).toBe(false);
});

it("el buscador se maneja con Intro y flechas", () => {
  const [input, lista, abrir] = [nodo("input"), nodo("ul"), vi.fn()];
  activarBuscador(input, lista, () => ({ conflictos: [conflicto("sudan", "Sudán"), conflicto("sursudan", "Sudán del Sur")], eventos: [] }), abrir, () => {});
  const tecla = (en: HTMLElement, key: string) => en.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  input.value = "sudan";
  input.dispatchEvent(new Event("input"));
  tecla(input, "Enter");
  expect(abrir).toHaveBeenCalledWith("sudan");
  tecla(input, "ArrowDown");
  expect(document.activeElement).toBe(lista.querySelectorAll("button")[0]);
  tecla(document.activeElement as HTMLElement, "ArrowDown");
  expect(document.activeElement).toBe(lista.querySelectorAll("button")[1]);
  input.value = "s";
  input.dispatchEvent(new Event("input"));
  expect(lista.children).toHaveLength(0);
});

it("el desplegable muestra la actividad de cada conflicto y se cierra devolviendo el foco", () => {
  const [chips, menu] = [nodo("nav"), nodo("div")];
  menu.id = "menu";
  menu.hidden = true;
  renderChips(chips, menu, [conflicto("sudan", "Sudán"), conflicto("malí", "Malí")], 1, () => {});
  chips.querySelector<HTMLElement>(".chip-mas")!.click();
  marcarActividad(menu, new Map([["sudan", 12]]), "48 h");
  expect([...menu.querySelectorAll(".menu-n")].map((x) => x.textContent)).toEqual(["12", ""]);
  expect(menu.querySelector<HTMLElement>('[data-id="sudan"]')!.title).toBe("12 eventos en 48 h");
  cerrarMenu(chips, menu, true);
  expect(menu.hidden).toBe(true);
  expect((document.activeElement as HTMLElement).className).toContain("chip-mas");
});

it("conMemoria guarda los aciertos y reintenta los fallos", async () => {
  const respuestas = [null, "ficha", "otra"];
  const pedir = vi.fn(async () => respuestas.shift() ?? null);
  const leer = conMemoria(pedir);
  expect(await leer("es")).toBeNull();
  expect(await leer("es")).toBe("ficha");
  expect(await leer("es")).toBe("ficha");
  expect(pedir).toHaveBeenCalledTimes(2);
});
