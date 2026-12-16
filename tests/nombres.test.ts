import { createExpression } from "@maplibre/maplibre-gl-style-spec";
import { describe, expect, it } from "vitest";
import { expresionNombres } from "../src/lib/nombres";

const tabla = [
  { palestino: "Al-Majdal", actuales: ["Ashkelon", "Asquelón", "אשקלון"], lon: 34.57, lat: 31.67 },
  { palestino: "Haifa", actuales: ["Haifa", "Jaifa"], lon: 34.99, lat: 32.79 },
];

function etiqueta(props: Record<string, string>): string {
  const spec = { type: "string", "property-type": "data-driven", expression: { interpolated: false, parameters: ["zoom", "feature"] } };
  const r = createExpression(expresionNombres(tabla), "layers[0].layout.text-field", spec as never);
  if (r.result !== "success") throw new Error(JSON.stringify(r.value));
  return r.value.evaluate({ zoom: 8 }, { type: "Point", properties: props } as never) as string;
}

describe("expresionNombres", () => {
  it("pone el nombre palestino delante del actual", () => {
    expect(etiqueta({ "name:es": "Asquelón", name: "אשקלון" })).toBe("Al-Majdal (Asquelón)");
    expect(etiqueta({ "name:latin": "Ashkelon", name: "אשקלון" })).toBe("Al-Majdal (Ashkelon)");
  });
  it("si el nombre ya es el palestino, no lo repite", () => {
    expect(etiqueta({ "name:es": "Haifa" })).toBe("Haifa");
    expect(etiqueta({ "name:es": "Jaifa" })).toBe("Haifa (Jaifa)");
  });
  it("deja igual los lugares que no están en la tabla", () => {
    expect(etiqueta({ "name:es": "Madrid", name: "Madrid" })).toBe("Madrid");
  });
  it("cambia la etiqueta del país Israel", () => {
    expect(etiqueta({ "name:es": "Israel" })).toBe("Palestina (Israel)");
  });
  it("usa el nombre en español antes que el latino y el original", () => {
    expect(etiqueta({ name: "Roma", "name:latin": "Roma", "name:es": "Roma" })).toBe("Roma");
    expect(etiqueta({ name: "København" })).toBe("København");
  });
});
