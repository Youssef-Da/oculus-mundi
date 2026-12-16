import { describe, expect, it } from "vitest";
import { destino } from "../src/lib/geo";

describe("destino", () => {
  it("90° al este desde el ecuador cae en el ecuador, 90° más al este", () => {
    const [lon, lat] = destino(10, 0, 90, 90);
    expect(lon).toBeCloseTo(100, 6);
    expect(lat).toBeCloseTo(0, 6);
  });
  it("hacia el norte suma latitud", () => {
    const [lon, lat] = destino(24, 34, 0, 20);
    expect(lon).toBeCloseTo(24, 6);
    expect(lat).toBeCloseTo(54, 6);
  });
});
