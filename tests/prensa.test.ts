import { describe, expect, it } from "vitest";
import { categoriaDePrensa } from "../scripts/lib/clasificar";
import { mergeWindow } from "../scripts/lib/events";
import { type Nomenclator, Ubicador, eventosDePrensa } from "../scripts/lib/prensa";
import type { Conflicto } from "../src/types";

const nom: Nomenclator = {
  lugares: [
    { nombre: "Marseille", lat: 43.3, lon: 5.37, pais: "fr", n: ["Marseille", "Marsella", "Marseilles"] },
    { nombre: "Paris", lat: 48.85, lon: 2.35, pais: "fr", n: ["Paris", "París"] },
    { nombre: "Girona", lat: 41.98, lon: 2.82, pais: "es", n: ["Girona", "Gerona"] },
    { nombre: "Zaporizhzhia", lat: 47.82, lon: 35.18, pais: "ua", n: ["Zaporizhzhia", "Zaporiyia"] },
  ],
  regiones: [{ nombre: "Cataluña", lat: 41.39, lon: 2.17, pais: "es", n: ["Cataluña", "Catalunya", "Puigdemont"] }],
  capitales: {
    fr: { nombre: "Francia", lat: 48.85, lon: 2.35 },
    es: { nombre: "España", lat: 40.42, lon: -3.7 },
    ua: { nombre: "Ucrania", lat: 50.45, lon: 30.52 },
  },
};
const terminos = { fr: "(Francia OR France OR French)", es: "(España OR Spain OR Renfe)", ua: "(Ucrania OR Ukraine)" };
const u = new Ubicador(nom, terminos);

describe("Ubicador", () => {
  it("prefiere la ciudad del titular y la nombra como el titular", () => {
    expect(u.ubicar({ titulo: "Miles de manifestantes en Marsella contra la reforma" })).toEqual({ lat: 43.3, lon: 5.37, pais: "fr", lugar: "Marsella, Francia" });
  });
  it("la ciudad gana a la región aunque la región salga antes", () => {
    expect(u.ubicar({ titulo: "Puigdemont, entre lágrimas en su regreso a Girona" })?.lugar).toBe("Girona, España");
  });
  it("una región con su nombre en español", () => {
    expect(u.ubicar({ titulo: "Puigdemont abre la puerta a repetir como candidato" })?.lugar).toBe("Cataluña, España");
  });
  it("si solo nombra el país, va a la capital con el país como lugar", () => {
    expect(u.ubicar({ titulo: "Spain's rail operator Renfe hit by cyberattack" })).toEqual({ lat: 40.42, lon: -3.7, pais: "es", lugar: "España" });
  });
  it("usa el contexto del canal si el titular no dice dónde", () => {
    expect(u.ubicar({ titulo: "Ciberataque a la Seguridad Social", contexto: "España" })?.pais).toBe("es");
  });
  it("sin lugar, nada", () => {
    expect(u.ubicar({ titulo: "Un ciberataque masivo" })).toBeNull();
  });
  it("no confunde una palabra en minúscula con una ciudad", () => {
    expect(u.lugarEn("la paris de la semana")).toBeNull();
  });
});

describe("categoriaDePrensa", () => {
  it("protestas y huelgas", () => {
    expect(categoriaDePrensa("Hundreds arrested at cost of living protests in France", false)).toBe("protesta");
    expect(categoriaDePrensa("Rail workers strike across France", false)).toBe("protesta");
  });
  it("«strikes» sin vocabulario laboral es un ataque", () => {
    expect(categoriaDePrensa("Live: Russian strikes kill four in Ukraine's Zaporizhzhia", true)).toBe("aereo");
  });
  it("un ciberataque no es un ataque armado", () => {
    expect(categoriaDePrensa("Spain hit by series of cyberattacks", false)).toBe("ciberataque");
    expect(categoriaDePrensa("Ataque informático contra el Ministerio del Interior", false)).toBe("ciberataque");
  });
  it("política y justicia", () => {
    expect(categoriaDePrensa("Puigdemont da un paso atrás en el Parlament", false)).toBe("politica");
    expect(categoriaDePrensa("Las investigaciones sobre la financiación de Vox: corrupción", false)).toBe("politica");
  });
  it("violencia sin contexto fuera de una guerra: fuera", () => {
    expect(categoriaDePrensa("Two killed in shooting at a bar", false)).toBeNull();
  });
  it("palabras que no son protesta", () => {
    expect(categoriaDePrensa("Vigili del fuoco di Catania, si insedia il nuovo comandante", false)).toBeNull();
  });
});

describe("eventosDePrensa", () => {
  const ucrania = { id: "ucrania", tipo: "guerra", encuadre: [30.5, 44.2, 40.4, 50.6] } as Conflicto;
  const ahora = new Date("2026-12-20T12:00:00Z");
  const entrada = (titulo: string, url: string) => ({ titulo, url, fecha: "2026-12-20T10:00:00.000Z", texto: "", idioma: "en" as const });
  it("una noticia por titular, con su conflicto si es una guerra", () => {
    const evs = eventosDePrensa(
      [
        entrada("Russian strikes kill four in Zaporizhzhia", "https://a.org/1"),
        entrada("Russian strikes kill four in Zaporizhzhia", "https://b.org/2"),
        entrada("Protests in Marseille", "https://a.org/3"),
      ],
      u,
      [ucrania],
      ahora,
    );
    expect(evs.map((e) => [e.cat, e.lugar, e.conflicto, e.codigo])).toEqual([
      ["aereo", "Zaporizhzhia, Ucrania", "ucrania", "prensa"],
      ["protesta", "Marseille, Francia", null, "prensa"],
    ]);
  });
  it("al unir ventanas, una noticia no se cuenta dos veces", () => {
    const [e] = eventosDePrensa([entrada("Protests in Marseille", "https://a.org/3")], u, [], ahora);
    expect(mergeWindow([e], [e], ahora)[0].n).toBe(1);
  });
});
