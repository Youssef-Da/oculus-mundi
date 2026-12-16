// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { el, enlace } from "../src/ui/dom";

describe("enlace", () => {
  it("crea enlaces http(s) externos", () => {
    const a = enlace("https://e.org/x", "Titular") as HTMLAnchorElement;
    expect(a.tagName).toBe("A");
    expect(a.rel).toContain("noopener");
  });
  it("no crea enlaces javascript:", () => {
    expect(enlace("javascript:alert(1)", "x").tagName).toBe("SPAN");
  });
  it("no interpreta el texto como HTML", () => {
    expect(el("p", "", "<img src=x onerror=alert(1)>").children.length).toBe(0);
  });
});
