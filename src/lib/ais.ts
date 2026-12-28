/** Barcos del Báltico en directo: la única zona en tensión con datos AIS abiertos que un navegador puede pedir sin clave. */
const API = "https://meri.digitraffic.fi/api/ais/v1";

export interface Barco {
  mmsi: number;
  lon: number;
  lat: number;
  rumbo: number;
  nudos: number;
  tipo: "petrolero" | "carga" | "otro";
  nombre: string;
  destino: string;
}

interface Posicion {
  mmsi: number;
  geometry: { coordinates: [number, number] };
  properties: { sog: number; cog: number; timestampExternal: number };
}
interface Buque {
  mmsi: number;
  name?: string;
  destination?: string;
  shipType?: number;
}

/** Une posiciones y nombres. Fuera los parados y los que llevan media hora sin emitir. */
export function juntarBarcos(posiciones: Posicion[], buques: Buque[], ahora: number): Barco[] {
  const porId = new Map(buques.map((b) => [b.mmsi, b]));
  return posiciones.flatMap((p) => {
    const { sog, cog, timestampExternal } = p.properties;
    // 102,3 nudos y 360° significan «sin dato» en AIS.
    if (sog < 0.5 || sog > 60 || ahora - timestampExternal > 30 * 60_000) return [];
    const b = porId.get(p.mmsi);
    const t = Math.floor((b?.shipType ?? 0) / 10);
    return [
      {
        mmsi: p.mmsi,
        lon: p.geometry.coordinates[0],
        lat: p.geometry.coordinates[1],
        rumbo: cog >= 360 ? 0 : cog,
        nudos: sog,
        tipo: t === 8 ? ("petrolero" as const) : t === 7 ? ("carga" as const) : ("otro" as const),
        nombre: (b?.name ?? "").trim(),
        destino: (b?.destination ?? "").trim(),
      },
    ];
  });
}

let buques: Promise<Buque[]> | null = null;

/** null si no se han podido leer. */
export async function barcosBaltico(): Promise<Barco[] | null> {
  const pedir = async <T>(ruta: string): Promise<T> => {
    const r = await fetch(`${API}/${ruta}`, { signal: AbortSignal.timeout(20_000) });
    if (!r.ok) throw new Error(String(r.status));
    return r.json() as Promise<T>;
  };
  try {
    // Los nombres apenas cambian: se piden una vez por visita.
    buques ??= pedir<Buque[]>("vessels");
    const [pos, bs] = await Promise.all([pedir<{ features: Posicion[] }>("locations"), buques]);
    return juntarBarcos(pos.features, bs, Date.now());
  } catch {
    buques = null;
    return null;
  }
}
