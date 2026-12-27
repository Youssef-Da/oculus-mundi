import { expect, it } from "vitest";
import { cifrasPalestina } from "../scripts/lib/cifras";

const gaza = (report_date: string, n: number, report_source = "mohtel") => ({
  report_date, report_source, ext_killed_cum: n, ext_killed_children_cum: 1, ext_killed_women_cum: 1, ext_med_killed_cum: 1, ext_press_killed_cum: 1, ext_injured_cum: 1,
});
const cis = (report_date: string, flash_source: string) => ({
  report_date, flash_source, killed_cum: 5, killed_children_cum: 1, injured_cum: 1, settler_attacks_cum: 1, displaced_persons_cum: 1,
});

it("fecha las cifras con el último parte real, no con los días rellenados", () => {
  const [g, c] = cifrasPalestina(
    [gaza("2026-11-01", 100), gaza("2026-11-20", 120), gaza("2026-12-20", 150), gaza("2026-12-24", 150, "missing")],
    [cis("2026-12-14", "un"), cis("2026-12-24", "fill")],
  );
  expect(g.hasta).toBe("2026-12-20");
  expect(g.filas[0].valor).toBe(150);
  expect(g.filas[1].valor).toBe(30);
  expect(c.hasta).toBe("2026-12-14");
});

it("una serie a la que le falta un campo se rechaza en vez de publicar un hueco", () => {
  expect(() => cifrasPalestina([{ report_date: "2026-12-20", report_source: "mohtel" }], [cis("2026-12-14", "un")])).toThrow(/ext_killed/);
  expect(() => cifrasPalestina([], [])).toThrow();
});
