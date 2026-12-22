// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { renderHeader } from "../src/ui/header";
import type { Meta } from "../src/types";

const now = new Date("2026-12-16T13:30:00Z");
const meta = (m: Partial<Meta>): Meta => ({
  actualizado: "2026-12-16T13:10:00Z", ok: true, errores: [], eventos_24h: 1200, eventos_72h: 2000,
  eventos_hasta: "2026-12-16T13:00:00Z", ...m,
});

describe("renderHeader", () => {
  it("datos al día", () => {
    const p = document.createElement("p");
    renderHeader(p, 12, meta({}), now);
    expect(p.textContent).toContain("Actualizado hace 20 min");
    expect(p.classList.contains("estado-aviso")).toBe(false);
  });
  it("avisa cuando GDELT lleva horas sin dar eventos aunque el workflow siga corriendo", () => {
    const p = document.createElement("p");
    renderHeader(p, 12, meta({ ok: false, eventos_hasta: "2026-12-16T07:00:00Z" }), now);
    expect(p.textContent).toContain("datos de hace 6 h");
    expect(p.classList.contains("estado-aviso")).toBe(true);
  });
  it("unas horas de retraso son normales: GitHub no ejecuta el cron a su hora", () => {
    const p = document.createElement("p");
    renderHeader(p, 12, meta({ actualizado: "2026-12-16T04:30:00Z", eventos_hasta: "2026-12-16T04:15:00Z" }), now);
    expect(p.textContent).toContain("Actualizado hace 9 h");
    expect(p.classList.contains("estado-aviso")).toBe(false);
  });
  it("sin red lo dice y no culpa a la actualización", () => {
    const p = document.createElement("p");
    renderHeader(p, 12, meta({}), now, false);
    expect(p.textContent).toBe("Sin conexión. Se muestran los datos de hace 20 min.");
    renderHeader(p, 12, null, now, false);
    expect(p.textContent).toContain("no están disponibles");
  });
  it("avisa cuando la actualización lleva más de medio día parada", () => {
    const p = document.createElement("p");
    renderHeader(p, 12, meta({ actualizado: "2026-12-15T23:00:00Z", eventos_hasta: "2026-12-15T23:00:00Z" }), now);
    expect(p.textContent).toContain("va con retraso");
  });
});
