import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { strFromU8, unzipSync } from "fflate";
import type { Conflicto, Evento, Meta, Noticia } from "../src/types";
import type { EventoCrudo } from "./lib/events";
import { agrupar, depurar, exportUrls, ficherosPendientes, mergeWindow, parseEventsCsv } from "./lib/events";
import { httpFetch } from "./lib/http";
import { type Canal, type Medios, mediosPara } from "./lib/news";
import { type EntradaDeCanal, leerCanal, noticiasDe } from "./lib/rss";
import { type Nomenclator, Ubicador, eventosDePrensa } from "./lib/prensa";
import { dominioEn, esDeportes } from "./lib/titulos";
import { validateConflicts, validateMedios } from "./lib/validate";

export interface UpdateOptions {
  fetch: typeof fetch;
  now: Date;
  /** URL base de la web ya publicada (p. ej. https://usuario.github.io/oculus-mundi), o null. */
  prevBase: string | null;
  outDir: string;
  dataDir: string;
  /** Nomenclátor para ubicar las noticias de prensa en el mapa (scripts/data/lugares.json); sin él, no se ubican. */
  lugares?: string;
  /** Mensajes de progreso (en el CLI, a stderr). */
  log?: (m: string) => void;
}

const TIEMPO_MAX = 30_000;
const EN_PARALELO = 8;
const mensaje = (e: unknown) => (e instanceof Error ? e.message : String(e));

class NoExiste extends Error {}

const suma = (evs: Evento[]) => evs.reduce((t, e) => t + e.n, 0);

/** Marca "YYYYMMDDHHMMSS" del nombre de un fichero de GDELT → ISO. */
function marcaDeUrl(url: string): string {
  const m = url.match(/(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\.export/)!;
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6])).toISOString();
}

export async function runUpdate(o: UpdateOptions): Promise<Meta> {
  const conflictos: Conflicto[] = JSON.parse(readFileSync(join(o.dataDir, "conflicts.json"), "utf8"));
  const invalidos = validateConflicts(conflictos);
  if (invalidos.length) throw new Error(`conflicts.json inválido: ${invalidos.join("; ")}`);
  const medios: Medios = JSON.parse(readFileSync(join(o.dataDir, "medios.json"), "utf8"));
  const mediosInvalidos = validateMedios(medios);
  if (mediosInvalidos.length) throw new Error(`medios.json inválido: ${mediosInvalidos.join("; ")}`);

  const pedir = async (url: string): Promise<Response> => {
    const r = await o.fetch(url, { signal: AbortSignal.timeout(TIEMPO_MAX) });
    if (r.status === 404) throw new NoExiste(`${url} → HTTP 404`);
    if (!r.ok) throw new Error(`${new URL(url).pathname} → HTTP ${r.status}`);
    return r;
  };
  /**
   * JSON ya publicado en la web anterior. null solo si no existe (primer despliegue);
   * cualquier otro fallo se lanza para no confundir un error de red con "no hay datos".
   */
  const previo = async <T>(ruta: string): Promise<T | null> => {
    if (!o.prevBase) return null;
    try {
      return (await (await pedir(`${o.prevBase.replace(/\/$/, "")}/data/live/${ruta}`)).json()) as T;
    } catch (e) {
      if (e instanceof NoExiste) return null;
      throw new Error(`no se pudo leer ${ruta} publicado: ${mensaje(e)}`);
    }
  };
  /** Como previo(), pero un fallo solo se registra (para datos que no se pueden perder del todo). */
  const previoTolerante = async <T>(ruta: string): Promise<T | null> => {
    try {
      return await previo<T>(ruta);
    } catch (e) {
      errores.push(mensaje(e));
      return null;
    }
  };

  const errores: string[] = [];
  const bloqueados = medios.bloqueados;
  const log = o.log ?? (() => {});
  mkdirSync(join(o.outDir, "news"), { recursive: true });

  // Eventos
  // Si la ventana publicada no se puede leer, se aborta: Pages conserva el último despliegue bueno.
  const eventosPrevios = (await previo<Evento[]>("events.json")) ?? [];
  const metaPrevia = await previoTolerante<Partial<Meta>>("meta.json");
  // Si la ventana publicada solo tiene eventos de un formato antiguo, se reconstruye desde cero.
  const actuales = eventosPrevios.filter((e) => typeof e?.cat === "string");
  const ventanaVacia = eventosPrevios.length > 0 && actuales.length === 0;
  // Sin meta.json, el evento más reciente marca el último fichero contado (su fecha es la del fichero).
  const masReciente = actuales.reduce<string | null>((m, e) => (m && m >= e.fecha ? m : e.fecha), null);
  let eventosHasta: string | null = ventanaVacia ? null : (metaPrevia?.eventos_hasta ?? masReciente);
  const cursor = ventanaVacia ? null : (eventosHasta ?? metaPrevia?.actualizado ?? null);
  const pendientes = ficherosPendientes(cursor, o.now);
  let nuevos: Evento[] = [];
  const crudos: EventoCrudo[] = [];
  try {
    // Solo los ficheros posteriores al cursor: los anteriores ya están sumados en la ventana publicada.
    const urls = exportUrls(await (await pedir("https://data.gdeltproject.org/gdeltv2/lastupdate.txt")).text(), pendientes).filter(
      (u) => !cursor || Date.parse(marcaDeUrl(u)) > Date.parse(cursor),
    );
    log(`eventos: descargando ${urls.length} ficheros de GDELT`);
    const leidos = new Set<string>();
    let primerError: unknown;
    const procesar = async (url: string) => {
      try {
        const ficheros = unzipSync(new Uint8Array(await (await pedir(url)).arrayBuffer()));
        for (const contenido of Object.values(ficheros)) {
          crudos.push(...parseEventsCsv(strFromU8(contenido), bloqueados));
        }
        leidos.add(url);
      } catch (e) {
        // GDELT a veces no publica algún fichero de 15 min, o anuncia el último antes de subirlo: se sigue con el resto.
        primerError ??= e;
        log(`eventos: no se pudo leer ${url}: ${mensaje(e)}`);
      }
    };
    for (let i = 0; i < urls.length; i += EN_PARALELO) {
      await Promise.all(urls.slice(i, i + EN_PARALELO).map(procesar));
    }
    // El cursor llega al fichero más reciente leído: los más nuevos que fallaron se piden en la próxima ejecución.
    const masNuevoLeido = urls.find((u) => leidos.has(u));
    if (urls.length && !masNuevoLeido) throw primerError;
    nuevos = agrupar(crudos, conflictos);
    if (masNuevoLeido) eventosHasta = marcaDeUrl(masNuevoLeido);
  } catch (e) {
    errores.push(`eventos: ${mensaje(e)}`);
    nuevos = [];
  }
  log(`eventos: ${crudos.length} nuevos en ${nuevos.length} grupos`);

  // Noticias: se leen todos los canales de medios.json y se reparten por conflicto con sus términos.
  const entradas: EntradaDeCanal[] = [];
  const caidos: string[] = [];
  const leerUno = async (c: Canal) => {
    let ultimoError: unknown;
    // Un reintento: algunos medios fallan de forma puntual (p. ej. un 404 de su caché a la primera).
    for (let intento = 0; intento < 2; intento++) {
      try {
        const leidas = leerCanal(await (await pedir(c.url)).text());
        if (!leidas.length) throw new Error("sin entradas");
        entradas.push(...leidas.map((e) => ({ ...e, idioma: c.idioma, contexto: c.contexto })));
        return;
      } catch (e) {
        ultimoError = e;
      }
    }
    caidos.push(c.url);
    log(`noticias: no se pudo leer ${c.url}: ${mensaje(ultimoError)}`);
  };
  for (let i = 0; i < medios.canales.length; i += EN_PARALELO) {
    await Promise.all(medios.canales.slice(i, i + EN_PARALELO).map(leerUno));
  }
  log(`noticias: ${entradas.length} entradas de ${medios.canales.length - caidos.length} de ${medios.canales.length} canales`);
  // Algún canal caído es normal; si fallan la mitad o más, algo va mal y se avisa.
  if (caidos.length * 2 >= medios.canales.length) errores.push(`noticias: ${caidos.length} de ${medios.canales.length} canales no responden`);
  for (const c of conflictos) {
    // Un fallo al leer las noticias publicadas aborta la ejecución (Pages conserva el último despliegue)
    // en vez de perderlas; solo un 404 (aún no existen) empieza de cero.
    const previas = (await previo<Noticia[]>(`news/${c.id}.json`)) ?? [];
    const noticias = noticiasDe(entradas, c.terminos, mediosPara(medios, c.id), previas, o.now);
    writeFileSync(join(o.outDir, "news", `${c.id}.json`), JSON.stringify(noticias));
    log(`noticias de ${c.id}: ${noticias.length}`);
  }

  // Noticias de cada ficha de país: el nombre del país (en varios idiomas) en el titular, o el contexto de un canal de
  // prensa nacional. Sin deportes. Medios de confianza de cualquier conflicto.
  const rutaPaises = join(o.dataDir, "paises-terminos.json");
  if (existsSync(rutaPaises)) {
    const terminosPais: Record<string, string> = JSON.parse(readFileSync(rutaPaises, "utf8"));
    const permitidos = [...new Set([...medios.confianza, ...Object.values(medios.por_conflicto).flat()])];
    const sinDeportes = entradas.filter((e) => !esDeportes(e.url));
    mkdirSync(join(o.outDir, "news", "paises"), { recursive: true });
    let total = 0;
    for (const [iso, terminos] of Object.entries(terminosPais)) {
      const previas = (await previoTolerante<Noticia[]>(`news/paises/${iso}.json`)) ?? [];
      const noticias = noticiasDe(sinDeportes, terminos, permitidos, previas, o.now);
      writeFileSync(join(o.outDir, "news", "paises", `${iso}.json`), JSON.stringify(noticias));
      total += noticias.length;
    }
    log(`noticias de países: ${total} en ${Object.keys(terminosPais).length} fichas`);
  }

  // Noticias de prensa en el mapa: las de las últimas 72 h de medios de confianza, con lugar y categoría.
  let dePrensa: Evento[] = [];
  const rutaLugares = o.lugares;
  if (rutaLugares && existsSync(rutaLugares) && existsSync(rutaPaises)) {
    try {
      const ubicador = new Ubicador(JSON.parse(readFileSync(rutaLugares, "utf8")) as Nomenclator, JSON.parse(readFileSync(rutaPaises, "utf8")));
      const permitidos = [...new Set([...medios.confianza, ...Object.values(medios.por_conflicto).flat()])];
      const desde = new Date(o.now.getTime() - 72 * 3600_000).toISOString();
      const recientes = entradas
        .filter((e) => e.fecha >= desde && !esDeportes(e.url) && dominioEn(e.url, permitidos))
        .sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
      // Los focos sin zonas en el mapa (la guerra híbrida, que abarca media Europa) no se cuentan como lugar de la noticia.
      const conZonas = conflictos.filter((c) => {
        const ruta = join(o.dataDir, "zones", `${c.id}.geojson`);
        return !existsSync(ruta) || (JSON.parse(readFileSync(ruta, "utf8")) as { features?: unknown[] }).features?.length !== 0;
      });
      dePrensa = eventosDePrensa(recientes, ubicador, conZonas, o.now);
      log(`prensa: ${dePrensa.length} noticias ubicadas en el mapa`);
    } catch (e) {
      errores.push(`prensa: ${mensaje(e)}`);
    }
  }
  const eventos = mergeWindow(depurar(eventosPrevios, conflictos), [...nuevos, ...dePrensa], o.now);
  writeFileSync(join(o.outDir, "events.json"), JSON.stringify(eventos));
  log(`eventos: ${eventos.length} en la ventana de 72 h`);

  const hace24h = o.now.getTime() - 24 * 3600_000;
  const meta: Meta = {
    actualizado: o.now.toISOString(),
    ok: errores.length === 0,
    errores,
    eventos_24h: suma(eventos.filter((e) => Date.parse(e.fecha) >= hace24h)),
    eventos_72h: suma(eventos),
    eventos_hasta: eventosHasta,
  };
  writeFileSync(join(o.outDir, "meta.json"), JSON.stringify(meta, null, 2));
  return meta;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runUpdate({
    fetch: httpFetch as typeof fetch,
    now: new Date(),
    prevBase: process.env.PAGES_URL ?? null,
    outDir: "public/data/live",
    dataDir: "public/data",
    lugares: "scripts/data/lugares.json",
    log: (m) => console.error(m),
  }).then(
    (meta) => {
      console.log(JSON.stringify(meta, null, 2));
    },
    (e) => {
      console.error(e);
      process.exit(1);
    },
  );
}
