const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export function timeAgo(iso: string, now: Date): string {
  const min = Math.floor((now.getTime() - Date.parse(iso)) / 60_000);
  if (min < 1) return "hace un momento";
  if (min < 60) return `hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  return d === 1 ? "hace 1 día" : `hace ${d} días`;
}

/** "2026-12-12" o ISO completo → "12 dic 2026" (fecha UTC). */
export function formatDate(iso: string): string {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
  return `${d.getUTCDate()} ${MESES[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** Id de conflicto a partir de location.hash; null si está vacío o mal codificado. */
export function idDesdeHash(hash: string): string | null {
  const crudo = hash.replace(/^#/, "");
  if (!crudo) return null;
  try {
    return decodeURIComponent(crudo);
  } catch {
    return null;
  }
}
