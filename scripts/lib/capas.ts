import type { Aire, AvisoAereo, NivelSancion, Regimen, Sanciones, Transitos } from "../../src/types";

/**
 * Capas geopolíticas que cambian solas: sanciones, espacio aéreo y barcos por los estrechos. Cada fuente se lee por
 * separado y una que falla no arrastra a las demás: se mantiene lo último publicado, que lleva su fecha.
 */
export const URL_UE = "https://www.sanctionsmap.eu/api/v1/regime";
export const URL_OFAC = "https://ofac.treasury.gov/sanctions-programs-and-country-information";
export const URL_EASA = "https://www.easa.europa.eu/en/domains/air-operations/czibs";
export const URL_TRANSITOS = "https://globaloilshock.com/assets/data/hormuz-transits-portwatch-latest.csv";
export const URL_MILITARES = "https://api.adsb.lol/v2/mil";

const fechaDe = (t: string): string => {
  const [d, m, a] = t.split("/");
  return `${a}-${m}-${d}`;
};

// ---------------------------------------------------------------- Sanciones

/** Qué motiva cada régimen de sanctionsmap.eu, por su id. Uno sin traducir sale con un título genérico. */
const TITULOS: Record<number, string> = {
  1: "Contra los talibanes",
  2: "Por la represión y el apoyo a la guerra de Rusia",
  4: "Contra quien amenace la paz y el orden constitucional",
  7: "Por la violencia política",
  8: "Por el golpe de Estado de 2021 y los ataques a civiles",
  9: "Por el conflicto armado",
  10: "Por la represión de Tiananmén, en 1989",
  11: "Por el conflicto del este del país",
  14: "Por la violencia de 2009",
  15: "Por el golpe de Estado de 2012",
  17: "Por violaciones graves de los derechos humanos",
  18: "Por el programa nuclear",
  19: "Heredadas de la época de Sadam Husein",
  20: "Por las armas nucleares y los misiles",
  21: "Embargo de armas a grupos no estatales",
  22: "Por el asesinato de Rafiq Hariri, en 2005",
  23: "Por el conflicto y la violación del embargo de armas",
  25: "Por la campaña contra las escuelas en alfabeto latino de Transnistria",
  26: "Por la desestabilización de Ucrania: sanciones económicas",
  29: "Por el conflicto y contra Al Shabab",
  30: "Por la guerra civil",
  31: "Por el conflicto de Darfur",
  32: "Contra responsables de la época de Asad",
  33: "Por la malversación de fondos públicos en la época de Ben Alí",
  34: "Por el asesinato de Rafiq Hariri, en 2005",
  36: "Por atacar la integridad territorial de Ucrania",
  37: "Por la anexión ilegal de Crimea y Sebastopol",
  39: "Contra los hutíes",
  40: "Embargo de armas por la represión",
  42: "Por obstruir la transición política",
  44: "Por la represión y el deterioro de la democracia",
  48: "Por la represión y las violaciones de derechos humanos",
  49: "Por las perforaciones en aguas de Chipre",
  51: "Por el bloqueo político",
  52: "Por la ocupación de zonas de Donetsk, Luhansk, Zaporiyia y Jersón",
  54: "Contra las bandas armadas",
  55: "Por los intentos de desestabilizar el país",
  56: "Por el apoyo militar a Rusia",
  57: "Por la guerra entre el Ejército y las RSF",
  58: "Por el golpe de Estado de 2023",
  59: "Por socavar la democracia",
  61: "Por la represión interna",
  63: "Por las acciones híbridas contra Europa",
};
/** Fuera: el estatuto de bloqueo frente a EE. UU., los que solo impiden reclamar y el de malversación en Ucrania. */
const SIN_CONTAR = new Set([16, 27, 28, 35, 38, 43]);
/** Castigan a Rusia aunque la base de datos las ponga en Ucrania. */
const DE_RUSIA = new Set([36, 37, 52]);

/** Venderle armas al país. Los vetos a comprárselas (Siria) no son un embargo contra él. */
const ARMAS = new Set([2, 4]);
/** Medidas que tocan sectores enteros de la economía, no a personas ni a material militar o de represión. */
const ECONOMICAS = new Set([12, 14, 16, 21, 23, 24, 26, 33, 34, 35, 36, 37, 39, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 55, 57, 58, 61, 62, 63, 64]);
/** «Aviones» y «buques» sueltos son inspecciones para vigilar un embargo de armas, no un castigo a la economía. */
const MINIMO_ECONOMICAS = 4;

const ORDEN: NivelSancion[] = ["embargo", "economicas", "armas", "personas"];
const masDuro = (a: NivelSancion, b: NivelSancion) => (ORDEN.indexOf(a) <= ORDEN.indexOf(b) ? a : b);

interface RegimenUE {
  id: number;
  amendment: number | null;
  adopted_by: { data: { title: string } };
  country: { data: { code?: string } | unknown[] };
  measures: { data: { suspend: boolean; type: { data: { id: number } } }[] };
}

/** Programas de la OFAC ligados a un país. Los temáticos (terrorismo, narcotráfico, ciberataques…) no se pintan. */
const PROGRAMAS: Record<string, { iso: string; titulo: string; nivel: NivelSancion }> = {
  "Afghanistan-Related Sanctions": { iso: "af", titulo: "Relacionadas con Afganistán", nivel: "personas" },
  "Balkans-Related Sanctions": { iso: "ba", titulo: "Relacionadas con los Balcanes occidentales", nivel: "personas" },
  "Belarus Sanctions": { iso: "by", titulo: "Bielorrusia", nivel: "personas" },
  "Burma-Related Sanctions": { iso: "mm", titulo: "Relacionadas con Myanmar", nivel: "personas" },
  "Central African Republic Sanctions": { iso: "cf", titulo: "República Centroafricana", nivel: "personas" },
  "Chinese Military Companies Sanctions": { iso: "cn", titulo: "Empresas militares chinas", nivel: "personas" },
  "Cuba Sanctions": { iso: "cu", titulo: "Embargo a Cuba", nivel: "embargo" },
  "Democratic Republic of the Congo-Related Sanctions": { iso: "cd", titulo: "Relacionadas con RD Congo", nivel: "personas" },
  "Hong Kong-Related Sanctions": { iso: "cn", titulo: "Relacionadas con Hong Kong", nivel: "personas" },
  "Iran Sanctions": { iso: "ir", titulo: "Embargo a Irán", nivel: "embargo" },
  "Iraq-Related Sanctions": { iso: "iq", titulo: "Relacionadas con Irak", nivel: "personas" },
  "Lebanon-Related Sanctions": { iso: "lb", titulo: "Relacionadas con el Líbano", nivel: "personas" },
  "Libya Sanctions": { iso: "ly", titulo: "Libia", nivel: "personas" },
  "Mali-Related Sanctions": { iso: "ml", titulo: "Relacionadas con Malí", nivel: "personas" },
  "Nicaragua-related Sanctions": { iso: "ni", titulo: "Relacionadas con Nicaragua", nivel: "personas" },
  "North Korea Sanctions": { iso: "kp", titulo: "Embargo a Corea del Norte", nivel: "embargo" },
  "Promoting Accountability for Assad and Regional Stabilization Sanctions (PAARSS)": { iso: "sy", titulo: "Contra responsables de la época de Asad", nivel: "personas" },
  "Russian Harmful Foreign Activities Sanctions": { iso: "ru", titulo: "Actividades exteriores de Rusia", nivel: "economicas" },
  "Somalia Sanctions": { iso: "so", titulo: "Somalia", nivel: "personas" },
  "South Sudan-Related Sanctions": { iso: "ss", titulo: "Relacionadas con Sudán del Sur", nivel: "personas" },
  "Sudan and Darfur Sanctions": { iso: "sd", titulo: "Sudán y Darfur", nivel: "personas" },
  "Ukraine-/Russia-related Sanctions": { iso: "ru", titulo: "Por la invasión de Ucrania", nivel: "economicas" },
  "Venezuela-Related Sanctions": { iso: "ve", titulo: "Relacionadas con Venezuela, con licencias que permiten parte del comercio", nivel: "economicas" },
  "Yemen-related Sanctions": { iso: "ye", titulo: "Relacionadas con Yemen", nivel: "personas" },
};

const MESES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const textoPlano = (html: string) =>
  html
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#0?39;|&rsquo;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ");

export function sancionesUE(json: unknown): { iso: string; nivel: NivelSancion; regimen: Regimen }[] {
  const datos = (json as { data?: RegimenUE[] })?.data;
  if (!Array.isArray(datos) || datos.length < 20) throw new Error("sanctionsmap: respuesta inesperada");
  return datos.flatMap((r) => {
    const codigo = Array.isArray(r.country.data) ? undefined : r.country.data?.code;
    if (!codigo || SIN_CONTAR.has(r.id)) return [];
    const tipos = new Set(r.measures.data.filter((m) => !m.suspend).map((m) => m.type.data.id));
    if (!tipos.size) return [];
    const economicas = [...tipos].filter((t) => ECONOMICAS.has(t)).length >= (DE_RUSIA.has(r.id) ? 1 : MINIMO_ECONOMICAS);
    const armas = [...tipos].some((t) => ARMAS.has(t));
    const medidas = [
      economicas ? "Restricciones económicas y comerciales" : "",
      armas ? "Embargo de armas" : "",
      tipos.has(6) ? "Bloqueo de bienes" : "",
      tipos.has(18) ? "Prohibición de entrada" : "",
      tipos.has(19) || tipos.has(27) ? "Veto a material de represión o vigilancia" : "",
      tipos.has(22) ? "Veto al comercio de bienes culturales" : "",
    ].filter(Boolean);
    const quien = r.adopted_by.data.title;
    const de: Regimen["de"] = [...(/EU/.test(quien) ? (["UE"] as const) : []), ...(/UN/.test(quien) ? (["ONU"] as const) : [])];
    return [
      {
        iso: DE_RUSIA.has(r.id) ? "ru" : codigo.toLowerCase(),
        nivel: economicas ? ("economicas" as const) : armas ? ("armas" as const) : ("personas" as const),
        regimen: {
          de,
          titulo: TITULOS[r.id] ?? "Régimen reciente, aún sin resumen en español",
          medidas,
          ...(r.amendment ? { fecha: new Date(r.amendment * 1000).toISOString().slice(0, 10) } : {}),
          url: `https://www.sanctionsmap.eu/#/main/details/${r.id}/?search=%7B%22value%22:%22%22,%22searchType%22:%7B%7D%7D`,
        },
      },
    ];
  });
}

export function sancionesOFAC(html: string): { iso: string; nivel: NivelSancion; regimen: Regimen }[] {
  const texto = textoPlano(html);
  const inicio = texto.indexOf("Active Sanctions Programs");
  if (inicio < 0) throw new Error("OFAC: no aparece la tabla de programas");
  const tabla = texto.slice(inicio);
  const res = Object.entries(PROGRAMAS).flatMap(([nombre, p]) => {
    const i = tabla.indexOf(nombre);
    if (i < 0) return [];
    const m = tabla.slice(i + nombre.length).match(/^\s*([A-Z][a-z]{2}) (\d{2}), (\d{4})/);
    const fecha = m ? `${m[3]}-${String(MESES.indexOf(m[1]) + 1).padStart(2, "0")}-${m[2]}` : undefined;
    return [{ iso: p.iso, nivel: p.nivel, regimen: { de: ["EE. UU." as const], titulo: p.titulo, medidas: [], ...(fecha ? { fecha } : {}), url: URL_OFAC } }];
  });
  if (res.length < 10) throw new Error(`OFAC: solo se reconocen ${res.length} programas`);
  return res;
}

export function juntarSanciones(listas: { iso: string; nivel: NivelSancion; regimen: Regimen }[], ahora: Date): Sanciones {
  const paises: Sanciones["paises"] = {};
  for (const { iso, nivel, regimen } of listas) {
    const p = (paises[iso] ??= { nivel, regimenes: [] });
    p.nivel = masDuro(p.nivel, nivel);
    p.regimenes.push(regimen);
  }
  return { actualizado: ahora.toISOString(), paises };
}

// ------------------------------------------------------------ Espacio aéreo

/** Nombre del espacio aéreo en los boletines de EASA → nombre en español y países que se pintan. */
const ZONAS_EASA: [RegExp, string, string[]][] = [
  [/Persian Gulf/, "Golfo Pérsico y golfo de Omán", ["bh", "kw", "qa", "ae", "om"]],
  [/Saudi Arabia/, "Arabia Saudí", ["sa"]],
  [/Jordan/, "Jordania", ["jo"]],
  [/Lebanon/, "Líbano", ["lb"]],
  [/Iraq/, "Irak", ["iq"]],
  [/Iran/, "Irán", ["ir"]],
  [/Israel/, "Israel", ["il"]],
  [/Russian Federation/, "Rusia", ["ru"]],
  [/South Sudan/, "Sudán del Sur", ["ss"]],
  [/Sudan/, "Sudán", ["sd"]],
  [/Ukraine/, "Ucrania", ["ua"]],
  [/Pakistan/, "Pakistán: Baluchistán y Jáiber Pastunjuá", ["pk"]],
  [/Afghanistan/, "Afganistán", ["af"]],
  [/Yemen/, "Yemen: región de información de vuelo de Saná", ["ye"]],
  [/Mali\b/, "Malí", ["ml"]],
  [/Libya/, "Libia", ["ly"]],
  [/Syria/, "Siria", ["sy"]],
  [/Somalia/, "Somalia", ["so"]],
  [/Cuba/, "Cuba", ["cu"]],
  [/Venezuela/, "Venezuela", ["ve"]],
  [/Ethiopia/, "Etiopía", ["et"]],
  [/Egypt/, "Egipto", ["eg"]],
  [/North Korea/, "Corea del Norte", ["kp"]],
  [/Kenya/, "Kenia", ["ke"]],
  [/Haiti/, "Haití", ["ht"]],
];

/** Boletines de zona de conflicto en vigor (CZIB) de la tabla de EASA. */
export function avisosEASA(html: string): AvisoAereo[] {
  const filas = html.split(/<tr[\s>]/).filter((f) => /cz-status-Active/.test(f));
  const avisos = filas.flatMap((f): AvisoAereo[] => {
    const titulo = textoPlano(f.match(/class="cz-title">([\s\S]*?)<\/div>/)?.[1] ?? "").trim();
    const numero = textoPlano(f.match(/class="czib_number">([\s\S]*?)<\/div>/)?.[1] ?? "").trim();
    const fechas = [...f.matchAll(/>\s*(\d{2}\/\d{2}\/\d{4})\s*</g)].map((m) => fechaDe(m[1]));
    const enlace = f.match(/href="(\/[^"]*czibs\/[^"]+)"/)?.[1];
    if (!titulo || fechas.length < 2) return [];
    const z = ZONAS_EASA.find(([re]) => re.test(titulo));
    return [{ zona: z?.[1] ?? titulo.replace(/^Airspace of (the )?/, ""), paises: z?.[2] ?? [], numero, desde: fechas[0], hasta: fechas.at(-1)!, url: enlace ? `https://www.easa.europa.eu${enlace}` : URL_EASA }];
  });
  if (!avisos.length) throw new Error("EASA: no se reconoce la tabla de boletines");
  return avisos;
}

/** Bloques de direcciones OACI de cada país (los que aparecen a menudo entre los aviones militares). */
const BLOQUES: [number, number, string][] = [
  [0x100000, 0x1fffff, "ru"], [0x300000, 0x33ffff, "it"], [0x340000, 0x37ffff, "es"], [0x380000, 0x3bffff, "fr"], [0x3c0000, 0x3fffff, "de"],
  [0x400000, 0x43ffff, "gb"], [0x448000, 0x44ffff, "be"], [0x458000, 0x45ffff, "dk"], [0x460000, 0x467fff, "fi"], [0x468000, 0x46ffff, "gr"],
  [0x478000, 0x47ffff, "no"], [0x480000, 0x487fff, "nl"], [0x488000, 0x48ffff, "pl"], [0x490000, 0x497fff, "pt"], [0x498000, 0x49ffff, "cz"],
  [0x4a0000, 0x4a7fff, "ro"], [0x4a8000, 0x4affff, "se"], [0x4b8000, 0x4bffff, "tr"], [0x710000, 0x717fff, "sa"], [0x718000, 0x71ffff, "kr"],
  [0x738000, 0x73ffff, "il"], [0x740000, 0x747fff, "jo"], [0x780000, 0x7bffff, "cn"], [0x7c0000, 0x7fffff, "au"], [0x800000, 0x83ffff, "in"],
  [0x840000, 0x87ffff, "jp"], [0x896000, 0x896fff, "ae"], [0xa00000, 0xafffff, "us"], [0xc00000, 0xc3ffff, "ca"], [0xe40000, 0xe7ffff, "br"],
];
export function paisDeAvion(hex: string): string | null {
  const n = Number.parseInt(hex, 16);
  return BLOQUES.find(([a, b]) => n >= a && n <= b)?.[2] ?? null;
}

export function avionesMilitares(json: unknown): Aire["militares"] {
  const ac = (json as { ac?: Record<string, unknown>[] })?.ac;
  if (!Array.isArray(ac)) throw new Error("adsb.lol: respuesta inesperada");
  return ac.flatMap((a) => {
    // En tierra o con la posición de hace más de un minuto, no se pinta. Las direcciones con «~» no son de la OACI.
    if (typeof a.lat !== "number" || typeof a.lon !== "number" || a.alt_baro === "ground" || Number(a.seen_pos ?? 0) > 60) return [];
    return [
      {
        lon: Number(a.lon.toFixed(2)),
        lat: Number(a.lat.toFixed(2)),
        rumbo: Math.round(Number(a.track ?? a.true_heading ?? 0)) || 0,
        tipo: String(a.t ?? "").slice(0, 8),
        vuelo: String(a.flight ?? "").trim().slice(0, 10),
        pais: String(a.hex).startsWith("~") ? null : paisDeAvion(String(a.hex)),
        pies: typeof a.alt_baro === "number" ? a.alt_baro : null,
      },
    ];
  });
}

/** Zonas en las que se cuentan los aviones de todo tipo, en un radio de 250 millas náuticas. */
export const CIELOS = [
  { id: "ucrania", nombre: "Ucrania", lon: 32, lat: 49 },
  { id: "baltico", nombre: "Báltico", lon: 20.5, lat: 57.5 },
  { id: "levante", nombre: "Levante", lon: 36, lat: 33 },
  { id: "golfo", nombre: "Golfo Pérsico", lon: 53, lat: 26 },
  { id: "iran", nombre: "Centro de Irán", lon: 54, lat: 33.5 },
  { id: "mar-rojo", nombre: "Sur del mar Rojo", lon: 42, lat: 15 },
  { id: "sudan", nombre: "Sudán", lon: 31, lat: 15 },
  { id: "taiwan", nombre: "Estrecho de Taiwán", lon: 120, lat: 24.3 },
] as const;
export const urlCielo = (c: { lat: number; lon: number }) => `https://api.adsb.lol/v2/point/${c.lat}/${c.lon}/250`;

// ------------------------------------------------------- Barcos por los estrechos

const COLUMNAS: Record<string, [string, string?]> = {
  ormuz: ["hormuz_total", "hormuz_tanker"],
  mandeb: ["bab_el_mandeb_total", "bab_el_mandeb_tanker"],
  suez: ["suez_total"],
  esperanza: ["cape_of_good_hope_total"],
};
/** Referencia: los diez primeros meses de 2023, antes de los ataques en el mar Rojo. */
const BASE = ["2023-01-01", "2023-10-31"];

export function transitos(csv: string): Transitos {
  const [cab, ...filas] = csv.trim().split(/\r?\n/).map((l) => l.split(","));
  const dias = filas.filter((f) => /^\d{4}-\d{2}-\d{2}$/.test(f[0]));
  if (cab[0] !== "date" || dias.length < 400) throw new Error("tránsitos: CSV inesperado");
  const media = (v: number[]) => Number((v.reduce((a, b) => a + b, 0) / v.length).toFixed(1));
  const pasos: Transitos["pasos"] = {};
  for (const [id, [total, tanques]] of Object.entries(COLUMNAS)) {
    const serie = (col: string, fs: string[][]) => {
      const i = cab.indexOf(col);
      if (i < 0) throw new Error(`tránsitos: falta ${col}`);
      const v = fs.map((f) => Number(f[i]));
      if (!v.length || v.some((x) => !Number.isFinite(x))) throw new Error(`tránsitos: ${col} con huecos`);
      return v;
    };
    const desde2023 = serie(total, dias.filter((f) => f[0] >= BASE[0]));
    const semanas: number[] = [];
    // Semanas completas contadas desde el final, para que la última sea la de los siete días más recientes.
    for (let fin = desde2023.length; fin >= 7; fin -= 7) semanas.unshift(media(desde2023.slice(fin - 7, fin)));
    pasos[id] = {
      media7: media(serie(total, dias.slice(-7))),
      base: media(serie(total, dias.filter((f) => f[0] >= BASE[0] && f[0] <= BASE[1]))),
      ...(tanques ? { petroleros7: media(serie(tanques, dias.slice(-7))) } : {}),
      semanas,
    };
  }
  return { hasta: dias.at(-1)![0], pasos };
}

// ---------------------------------------------------------------- Todo junto

export interface EntornoCapas {
  /** Descarga con reintentos ya resueltos por quien llama; lanza si no hay respuesta buena. */
  pedir: (url: string) => Promise<Response>;
  /** Fichero ya publicado, o null. */
  previo: <T>(ruta: string) => Promise<T | null>;
  escribir: (ruta: string, datos: unknown) => void;
  now: Date;
  log: (m: string) => void;
}

export async function actualizarCapas(e: EntornoCapas): Promise<void> {
  const mensaje = (x: unknown) => (x instanceof Error ? x.message : String(x));
  const json = async (u: string) => (await e.pedir(u)).json();
  const texto = async (u: string) => (await e.pedir(u)).text();
  const anterior = <T>(ruta: string) => e.previo<T>(ruta).catch(() => null);
  const conRespaldo = async <T>(ruta: string, hacer: () => Promise<T>) => {
    let datos: T | null;
    try {
      datos = await hacer();
    } catch (x) {
      e.log(`capas: ${ruta}: ${mensaje(x)}; se mantiene lo publicado`);
      datos = await anterior<T>(ruta);
    }
    if (datos) e.escribir(ruta, datos);
  };

  // Las dos mitades de las sanciones van juntas: con una sola, un país parecería menos sancionado de lo que está.
  const sanciones = conRespaldo<Sanciones>("capas/sanciones.json", async () => {
    const [ue, ofac] = await Promise.all([json(URL_UE), texto(URL_OFAC)]);
    return juntarSanciones([...sancionesUE(ue), ...sancionesOFAC(ofac)], e.now);
  });
  const barcos = conRespaldo<Transitos>("capas/transitos.json", async () => transitos(await texto(URL_TRANSITOS)));
  const aire = (async () => {
    let avisos: Pick<Aire, "avisos" | "avisos_leidos"> | null = null;
    try {
      avisos = { avisos: avisosEASA(await texto(URL_EASA)), avisos_leidos: e.now.toISOString() };
    } catch (x) {
      e.log(`capas: ${mensaje(x)}; se mantienen los avisos publicados`);
      avisos = await anterior<Aire>("capas/aire.json");
    }
    let aviones: Pick<Aire, "hora" | "militares" | "cielos"> = { hora: null, militares: [], cielos: [] };
    try {
      const militares = avionesMilitares(await json(URL_MILITARES));
      const cielos: Aire["cielos"] = [];
      // De una en una: es un servicio voluntario y gratuito.
      for (const c of CIELOS) {
        const ac = ((await json(urlCielo(c))) as { ac?: unknown[] }).ac;
        if (!Array.isArray(ac)) throw new Error("adsb.lol: recuento inesperado");
        cielos.push({ ...c, n: ac.length });
      }
      aviones = { hora: e.now.toISOString(), militares, cielos };
    } catch (x) {
      // Una foto vieja de los aviones no sirve de nada: mejor decir que no la hay.
      e.log(`capas: aviones: ${mensaje(x)}`);
    }
    const hoy = e.now.toISOString().slice(0, 10);
    e.escribir("capas/aire.json", { ...aviones, avisos: (avisos?.avisos ?? []).filter((a) => a.hasta >= hoy), avisos_leidos: avisos?.avisos_leidos ?? null } satisfies Aire);
  })();
  await Promise.all([sanciones, barcos, aire]);
}
