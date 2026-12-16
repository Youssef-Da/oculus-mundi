import { describe, expect, it } from "vitest";
import { mediosPara } from "../scripts/lib/news";

describe("mediosPara", () => {
  const medios = { canales: [], confianza: ["reuters.com"], por_conflicto: { palestina: ["wafa.ps"] }, bloqueados: ["jpost.com"] };
  it("usa la lista del conflicto si la tiene y si no la general", () => {
    expect(mediosPara(medios, "palestina")).toEqual(["wafa.ps"]);
    expect(mediosPara(medios, "sudan")).toEqual(["reuters.com"]);
  });
});
