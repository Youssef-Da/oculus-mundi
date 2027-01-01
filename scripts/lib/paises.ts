import { readFileSync } from "node:fs";
import type { Conflicto } from "../../src/types";

/**
 * Códigos FIPS 10-4 (los que usa GDELT en ActionGeo_CountryCode) → ISO 3166-1 alfa-2 en minúsculas,
 * que es como se llaman las banderas de flag-icons. Gaza (GZ), Cisjordania (WE) e Israel (IS)
 * se muestran con la bandera de Palestina.
 */
const FIPS: Record<string, string> = {
  AF: "af", AL: "al", AG: "dz", AQ: "as", AN: "ad", AO: "ao", AV: "ai", AC: "ag", AR: "ar", AM: "am",
  AA: "aw", AS: "au", AU: "at", AJ: "az", BF: "bs", BA: "bh", BG: "bd", BB: "bb", BO: "by", BE: "be",
  BH: "bz", BN: "bj", BD: "bm", BT: "bt", BL: "bo", BK: "ba", BC: "bw", BR: "br", BX: "bn", BU: "bg",
  UV: "bf", BM: "mm", BY: "bi", CB: "kh", CM: "cm", CA: "ca", CV: "cv", CJ: "ky", CT: "cf", CD: "td",
  CI: "cl", CH: "cn", CO: "co", CN: "km", CG: "cd", CF: "cg", CW: "ck", CS: "cr", IV: "ci", HR: "hr",
  CU: "cu", CY: "cy", EZ: "cz", DA: "dk", DJ: "dj", DO: "dm", DR: "do", EC: "ec", EG: "eg", ES: "sv",
  EK: "gq", ER: "er", EN: "ee", WZ: "sz", ET: "et", FJ: "fj", FI: "fi", FR: "fr", FG: "gf", FP: "pf",
  GB: "ga", GA: "gm", GG: "ge", GM: "de", GH: "gh", GI: "gi", GR: "gr", GL: "gl", GJ: "gd", GP: "gp",
  GQ: "gu", GT: "gt", GK: "gg", GV: "gn", PU: "gw", GY: "gy", HA: "ht", HO: "hn", HK: "hk", HU: "hu",
  IC: "is", IN: "in", ID: "id", IR: "ir", IZ: "iq", EI: "ie", IM: "im", IS: "ps", IT: "it", JM: "jm",
  JA: "jp", JE: "je", JO: "jo", KZ: "kz", KE: "ke", KR: "ki", KN: "kp", KS: "kr", KV: "xk", KU: "kw",
  KG: "kg", LA: "la", LG: "lv", LE: "lb", LT: "ls", LI: "lr", LY: "ly", LS: "li", LH: "lt", LU: "lu",
  MC: "mo", MA: "mg", MI: "mw", MY: "my", MV: "mv", ML: "ml", MT: "mt", RM: "mh", MB: "mq", MR: "mr",
  MP: "mu", MF: "yt", MX: "mx", FM: "fm", MD: "md", MN: "mc", MG: "mn", MJ: "me", MH: "ms", MO: "ma",
  MZ: "mz", WA: "na", NR: "nr", NP: "np", NL: "nl", NC: "nc", NZ: "nz", NU: "ni", NG: "ne", NI: "ng",
  MK: "mk", NO: "no", MU: "om", PK: "pk", PS: "pw", PM: "pa", PP: "pg", PA: "py", PE: "pe", RP: "ph",
  PL: "pl", PO: "pt", RQ: "pr", QA: "qa", RE: "re", RO: "ro", RS: "ru", RW: "rw", SC: "kn", ST: "lc",
  VC: "vc", WS: "ws", SM: "sm", TP: "st", SA: "sa", SG: "sn", RI: "rs", SE: "sc", SL: "sl", SN: "sg",
  LO: "sk", SI: "si", BP: "sb", SO: "so", SF: "za", OD: "ss", SP: "es", CE: "lk", SU: "sd", NS: "sr",
  SW: "se", SZ: "ch", SY: "sy", TW: "tw", TI: "tj", TZ: "tz", TH: "th", TT: "tl", TO: "tg", TN: "to",
  TD: "tt", TS: "tn", TU: "tr", TX: "tm", TK: "tc", TV: "tv", UG: "ug", UP: "ua", AE: "ae", UK: "gb",
  US: "us", UY: "uy", UZ: "uz", NH: "vu", VT: "va", VE: "ve", VM: "vn", VI: "vg", VQ: "vi", WI: "eh",
  YM: "ye", ZA: "zm", ZI: "zw", GZ: "ps", WE: "ps", NT: "cw", SB: "pm", WF: "wf", PC: "pn", SH: "sh",
};

export function fipsAIso(fips: string): string | null {
  return FIPS[fips] ?? null;
}

/** Nombres de `paises` de conflicts.json que no son el de una ficha de país. GDELT da a Israel el código de Palestina. */
const ALIAS: Record<string, string[]> = {
  "Estados del Golfo": ["sa", "ae", "qa", "kw", "bh", "om"],
  "RD Congo": ["cd"],
  "Sáhara Occidental": ["eh"],
  "Estado de Palestina": ["ps", "il"],
  Israel: ["il", "ps"],
};
let porNombre: Map<string, string> | undefined;

/** Códigos ISO de un país nombrado en conflicts.json; vacío si no se conoce. */
export function isosDe(nombre: string): string[] {
  if (ALIAS[nombre]) return ALIAS[nombre];
  porNombre ??= new Map(
    (JSON.parse(readFileSync(new URL("../../herramientas/paises/lista.json", import.meta.url), "utf8")) as { iso: string; nombre: string }[]).map((p) => [p.nombre, p.iso]),
  );
  const iso = porNombre.get(nombre);
  return iso ? [iso] : [];
}

const area = (c: Conflicto) => (c.encuadre[2] - c.encuadre[0]) * (c.encuadre[3] - c.encuadre[1]);

/**
 * Busca el conflicto de un suceso: el de encuadre más pequeño que lo contiene y en el que participa su país. Los encuadres
 * son rectángulos que se pisan: sin mirar el país, Damasco caía en el Líbano y Gedaref (Sudán) en Etiopía.
 */
export function buscadorDeConflicto(conflictos: readonly Conflicto[]): (lat: number, lon: number, pais: string | null) => Conflicto | undefined {
  const ordenados = [...conflictos].sort((a, b) => area(a) - area(b)).map((c) => ({ c, isos: new Set((c.paises ?? []).flatMap(isosDe)) }));
  return (lat, lon, pais) =>
    ordenados.find(({ c: { encuadre: [o, s, e, n] }, isos }) => lon >= o && lon <= e && lat >= s && lat <= n && (!pais || !isos.size || isos.has(pais)))?.c;
}
