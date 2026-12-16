import { describe, expect, it } from "vitest";
import { fipsAIso } from "../scripts/lib/paises";

describe("fipsAIso", () => {
  it.each([
    ["UP", "ua"],
    ["RS", "ru"],
    ["SU", "sd"],
    ["SW", "se"],
    ["NL", "nl"],
    ["BE", "be"],
    ["FR", "fr"],
    ["IT", "it"],
    ["LY", "ly"],
    ["IZ", "iq"],
    ["LE", "lb"],
    ["SY", "sy"],
    ["YM", "ye"],
    ["UK", "gb"],
    ["GM", "de"],
    ["SP", "es"],
    ["MX", "mx"],
    ["GZ", "ps"],
    ["WE", "ps"],
    ["IS", "ps"],
  ])("%s → %s", (fips, iso) => {
    expect(fipsAIso(fips)).toBe(iso);
  });
  it("devuelve null si no lo conoce", () => {
    expect(fipsAIso("XX")).toBeNull();
    expect(fipsAIso("")).toBeNull();
  });
});
