import { describe, expect, it } from "vitest";
import { formatDate, idDesdeHash, timeAgo } from "../src/lib/time";

const now = new Date("2026-12-16T13:00:00Z");
const antes = (ms: number) => new Date(now.getTime() - ms).toISOString();

describe("timeAgo", () => {
  it("minutos", () => expect(timeAgo(antes(5 * 60_000), now)).toBe("hace 5 min"));
  it("menos de un minuto", () => expect(timeAgo(antes(10_000), now)).toBe("hace un momento"));
  it("horas", () => expect(timeAgo(antes(3 * 3600_000), now)).toBe("hace 3 h"));
  it("un día", () => expect(timeAgo(antes(30 * 3600_000), now)).toBe("hace 1 día"));
  it("días", () => expect(timeAgo(antes(50 * 3600_000), now)).toBe("hace 2 días"));
});

describe("formatDate", () => {
  it("fecha corta en español", () => expect(formatDate("2026-12-12")).toBe("12 dic 2026"));
  it("acepta ISO completo", () => expect(formatDate("2026-03-01T22:00:00Z")).toBe("1 mar 2026"));
});

describe("idDesdeHash", () => {
  it("decodifica el id", () => expect(idDesdeHash("#sud%C3%A1n")).toBe("sudán"));
  it("devuelve null con un hash vacío", () => expect(idDesdeHash("")).toBeNull());
  it("no lanza con un hash mal codificado", () => expect(idDesdeHash("#%E0%")).toBeNull());
});
