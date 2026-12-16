import { describe, expect, it } from "vitest";
import { dominio, tituloDesdeUrl } from "../scripts/lib/titulos";

describe("tituloDesdeUrl", () => {
  it.each([
    ["https://x.com/news/israeli-strike-kills-five-in-khan-younis-12345.html", "Israeli strike kills five in khan younis"],
    ["https://x.com/2026/12/16/gang_shooting_in_uppsala/", "Gang shooting in uppsala"],
    ["https://x.com/a/sudan-rsf-attack-el-fasher?utm=1", "Sudan rsf attack el fasher"],
  ])("%s", (url, titulo) => {
    expect(tituloDesdeUrl(url)).toBe(titulo);
  });
  it.each(["https://x.com/a/123456", "https://x.com/index.html", "https://x.com/", "no es url", "https://x.com/a/b4f9c2e1a7d3b5f8c9e2a1d4"])(
    "sin titular legible: %s",
    (url) => {
      expect(tituloDesdeUrl(url)).toBeNull();
    },
  );
});

describe("dominio", () => {
  it("quita www. y respeta otros subdominios", () => {
    expect(dominio("https://www.aljazeera.com/x")).toBe("aljazeera.com");
    expect(dominio("https://english.wafa.ps/x")).toBe("english.wafa.ps");
    expect(dominio("nada")).toBe("");
  });
});
