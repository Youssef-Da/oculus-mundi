import { describe, expect, it } from "vitest";
import { categoriaDePrensa, categoriasDelTitular, clasificar, segunPais, tieneContexto } from "../scripts/lib/clasificar";

describe("clasificar", () => {
  it("confirma la categoría de GDELT cuando el titular la respalda", () => {
    expect(clasificar("combate", "Rsf shells market in khartoum")).toBe("combate");
    expect(clasificar("protesta", "Thousands protest in Belgrade against the government")).toBe("protesta");
  });
  it("reclasifica a la más grave que confirme el titular", () => {
    expect(clasificar("combate", "Israeli strike kills five in Gaza")).toBe("aereo");
    expect(clasificar("detencion", "Gunmen attack village in Zamfara")).toBe("ataque");
  });
  it("descarta lo que el titular no confirma o es un suceso ajeno", () => {
    expect(clasificar("combate", "Korean air takes off as integrated airline")).toBeNull();
    expect(clasificar("detencion", "Eva armisen the spanish artist who paints in barcelona")).toBeNull();
    expect(clasificar("combate", "Boat fire at french creek marina causes extensive damage")).toBeNull();
    expect(clasificar("ataque", "Driver dies after crash on highway")).toBeNull();
  });
  it("una huelga es una protesta, no un bombardeo", () => {
    expect(clasificar("protesta", "Dock workers strike in Antwerp")).toBe("protesta");
  });
  it("una protesta contra un bombardeo es una protesta, no un bombardeo", () => {
    expect(clasificar("aereo", "Protesters supporters us strikes cuba gather kansas city")).toBe("protesta");
    expect(clasificar("protesta", "Louisville rallies cub airstrikes president trump")).toBe("protesta");
    expect(clasificar("combate", "Demonstrators in vancouver denounce u s strikes on cuba")).toBe("protesta");
    expect(clasificar("aereo", "Israeli strike kills five in Gaza")).toBe("aereo");
  });
  it("«striking» sin vocabulario laboral no es una huelga", () => {
    expect(categoriaDePrensa("7 oil tankers catch fire after striking naval mines in Strait of Hormuz, Iran says", true)).not.toBe("protesta");
    expect(categoriaDePrensa("Striking teachers march in Brussels", false)).toBe("protesta");
  });
  it("la diplomacia necesita un titular que la confirme, y un titular diplomático pasa a diplomacia", () => {
    expect(clasificar("diplomacia", "Syria and Lebanon reopen embassies")).toBe("diplomacia");
    expect(clasificar("diplomacia", "Minister visits flower show")).toBeNull();
    expect(clasificar("detencion", "Ukraine and Russia conduct another prisoner exchange")).toBe("diplomacia");
  });
  it("sin titular se queda la categoría de GDELT, salvo la diplomacia", () => {
    expect(clasificar("combate", null)).toBe("combate");
    expect(clasificar("diplomacia", null)).toBeNull();
  });
  it("palabras completas, en varios idiomas y sin tildes", () => {
    expect(categoriasDelTitular("Bombardeo israelí en el sur del Líbano")).toContain("aereo");
    expect(categoriasDelTitular("Tregua en Gaza: negociaciones en El Cairo")).toContain("diplomacia");
    expect(categoriasDelTitular("According to the report")).not.toContain("diplomacia");
  });
  it("un bombardeo de EE. UU. contado desde EE. UU. es política, no un bombardeo allí", () => {
    expect(segunPais("aereo", "us")).toBe("politica");
    expect(segunPais("aereo", "cu")).toBe("aereo");
    expect(segunPais("ataque", "us")).toBe("ataque");
  });
  it("contexto político o armado", () => {
    expect(tieneContexto("Journalist arrested in Istanbul")).toBe(true);
    expect(tieneContexto("Man arrested for kicking woman in San Antonio")).toBe(false);
  });
});
