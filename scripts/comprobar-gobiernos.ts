/**
 * Compara los líderes de public/data/paises.json con Wikidata y escribe un informe en
 * Markdown con lo que no cuadra. No cambia ningún dato: solo avisa.
 *
 * Comprueba dos cosas:
 *  1. Jefes de Estado (P35) y de Gobierno (P6) vigentes en Wikidata que no aparecen en la ficha.
 *  2. Personas de la ficha (líderes y ministros) que Wikidata da por fallecidas.
 *
 * Los falsos positivos conocidos se silencian en herramientas/paises/comprobacion-ignorar.json.
 *
 * Uso: npx tsx scripts/comprobar-gobiernos.ts [salida.md]
 * La primera línea del informe dice cómo ha ido:
 *  - "AVISOS: n"       hay diferencias que revisar.
 *  - "SIN AVISOS"      se ha comparado todo y cuadra.
 *  - "NO COMPROBADO"   Wikidata o Wikipedia no han respondido: no se sabe si algo ha cambiado.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { ErrorHttp, type Esperar, conReintentos, dormir, esperaPedida } from "./lib/reintentos";

// La política de Wikimedia pide un agente que identifique el programa y una dirección donde informarse.
const AGENTE = "oculus-mundi/1.0 (https://github.com/Youssef-Da/oculus-mundi)";
/** Pausa entre peticiones, para no cargar un servicio gratuito, y tras un 403 (bloqueo temporal por exceso de uso). */
const PAUSA = 1_000;
const PAUSA_403 = 90_000;
const SPARQL = "https://query.wikidata.org/sparql";

interface Persona {
  cargo: string;
  nombre: string;
  desde?: string;
  wiki?: string;
}

/** Cargos de la ficha que equivalen a jefe de Gobierno (P6) o de Estado (P35); uno puede ser ambos. */
const JEFE_GOBIERNO = /(?<!vice)primer[ao]? ministr|jef[ea] de gobierno|jefe del gobierno|canciller|taoiseach|presidente del gobierno|consejo de ministros|ministro de estado/i;
const JEFE_ESTADO = /^(rey|reina|sultán|emir|príncipe soberano|gran duque|presidente|presidenta)(?=[\s,(]|$)(?! del gobierno| del consejo de ministros)/i;
const esJefe = (c: Persona, prop: string) =>
  prop === "P6" ? JEFE_GOBIERNO.test(c.cargo) : JEFE_ESTADO.test(c.cargo) || !JEFE_GOBIERNO.test(c.cargo);

interface Pais {
  iso: string;
  nombre: string;
  gobierno?: { lideres: Persona[]; ministros?: Persona[] };
}
interface Ignorar {
  /** QID de Wikidata → motivo. Se ignora como "jefe que falta". */
  jefes: Record<string, string>;
}

async function pedirUnaVez(f: typeof fetch, url: string, cuerpo?: URLSearchParams): Promise<unknown> {
  const r = await f(url, {
    method: cuerpo ? "POST" : "GET",
    body: cuerpo,
    headers: { "user-agent": AGENTE, accept: "application/json" },
    signal: AbortSignal.timeout(90_000),
  });
  if (r.ok) return await r.json();
  const motivo = (await r.text().catch(() => "")).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 200);
  throw new ErrorHttp(`${new URL(url).hostname} → HTTP ${r.status}${motivo ? `: ${motivo}` : ""}`, r.status, esperaPedida(r.headers.get("retry-after")));
}

/** Petición con reintentos. Un 403 se repite una sola vez, tras una pausa larga: insistir alargaría el bloqueo. */
export async function pedir(url: string, cuerpo?: URLSearchParams, f: typeof fetch = fetch, esperar: Esperar = dormir): Promise<unknown> {
  await esperar(PAUSA);
  const intento = () => conReintentos(() => pedirUnaVez(f, url, cuerpo), { esperas: [5_000, 15_000, 45_000], esperar });
  try {
    return await intento();
  } catch (e) {
    if (!(e instanceof ErrorHttp) || e.estado !== 403) throw e;
    await esperar(PAUSA_403);
    return await intento();
  }
}

type Fila = Record<string, { value: string }>;
async function sparql(consulta: string): Promise<Fila[]> {
  const json = (await pedir(SPARQL, new URLSearchParams({ format: "json", query: consulta }))) as {
    results: { bindings: Fila[] };
  };
  return json.results.bindings;
}
const qid = (uri: string) => uri.slice(uri.lastIndexOf("/") + 1);

/** "es:Título" → QID, en lotes de 50 por idioma. Sigue redirecciones. */
async function resolverWikis(wikis: string[]): Promise<Map<string, string>> {
  const porIdioma = new Map<string, string[]>();
  for (const w of new Set(wikis)) {
    const [idioma, ...resto] = w.split(":");
    const lista = porIdioma.get(idioma) ?? [];
    lista.push(resto.join(":"));
    porIdioma.set(idioma, lista);
  }
  const res = new Map<string, string>();
  for (const [idioma, titulos] of porIdioma) {
    for (let i = 0; i < titulos.length; i += 50) {
      const lote = titulos.slice(i, i + 50);
      const url =
        `https://${idioma}.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1` +
        `&prop=pageprops&ppprop=wikibase_item&titles=${encodeURIComponent(lote.join("|"))}`;
      const json = (await pedir(url)) as {
        query: {
          normalized?: { from: string; to: string }[];
          redirects?: { from: string; to: string }[];
          pages: { title: string; pageprops?: { wikibase_item?: string } }[];
        };
      };
      const q = json.query;
      const destino = (t: string) => {
        t = q.normalized?.find((n) => n.from === t)?.to ?? t;
        return q.redirects?.find((r) => r.from === t)?.to ?? t;
      };
      for (const t of lote) {
        const item = q.pages.find((p) => p.title === destino(t))?.pageprops?.wikibase_item;
        if (item) res.set(`${idioma}:${t}`, item);
      }
    }
  }
  return res;
}

export interface Aviso {
  iso: string;
  pais: string;
  texto: string;
}

async function comprobar(): Promise<{ avisos: Aviso[]; sinWiki: string[]; desfasados: Aviso[] }> {
  const paises = JSON.parse(readFileSync("public/data/paises.json", "utf8")) as Pais[];
  const ignorar = JSON.parse(readFileSync("herramientas/paises/comprobacion-ignorar.json", "utf8")) as Ignorar;
  const conGobierno = paises.filter((p) => p.gobierno);

  const personas = conGobierno.flatMap((p) =>
    [...p.gobierno!.lideres, ...(p.gobierno!.ministros ?? [])].map((c) => ({ pais: p, c })),
  );
  const qids = await resolverWikis(personas.flatMap(({ c }) => (c.wiki ? [c.wiki] : [])));
  // Elementos fusionados en Wikidata: la página de Wikipedia puede seguir apuntando al antiguo.
  const viejos = [...new Set(qids.values())];
  for (let i = 0; i < viejos.length; i += 200) {
    const valores = viejos.slice(i, i + 200).map((q) => `wd:${q}`).join(" ");
    for (const f of await sparql(`SELECT ?x ?y WHERE { VALUES ?x { ${valores} } ?x owl:sameAs ?y . }`))
      for (const [w, q] of qids) if (q === qid(f.x.value)) qids.set(w, qid(f.y.value));
  }
  const sinWiki = personas
    .filter(({ c }) => c.wiki && !qids.has(c.wiki))
    .map(({ pais, c }) => `${pais.nombre}: ${c.nombre} (${c.wiki})`);

  // Países: código ISO → ítem. Kosovo y Palestina tienen código en Wikidata.
  const codigos = conGobierno.map((p) => `"${p.iso.toUpperCase()}"`).join(" ");
  const filasPais = await sparql(`SELECT ?code ?c WHERE { VALUES ?code { ${codigos} } ?c wdt:P297 ?code . }`);
  const itemDe = new Map(filasPais.map((f) => [f.code.value.toLowerCase(), qid(f.c.value)]));

  // Jefes vigentes: declaraciones P35/P6 no obsoletas y sin fecha de fin.
  const items = [...new Set(itemDe.values())].map((q) => `wd:${q}`).join(" ");
  const filasJefes = await sparql(`
    SELECT ?c ?prop ?h ?hLabel ?rank ?ini WHERE {
      VALUES ?c { ${items} }
      VALUES (?prop ?ps) { (p:P35 ps:P35) (p:P6 ps:P6) }
      ?c ?prop ?st . ?st ?ps ?h ; wikibase:rank ?rank .
      FILTER(?rank != wikibase:DeprecatedRank)
      FILTER NOT EXISTS { ?st pq:P582 ?fin }
      OPTIONAL { ?st pq:P580 ?ini }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "es,en". }
    }`);

  // Una respuesta a medias parecería «todo cuadra»: casi todos los países tienen algún jefe vigente en Wikidata.
  const conJefe = new Set(filasJefes.map((f) => qid(f.c.value))).size;
  if (conJefe < itemDe.size * 0.8 || itemDe.size < conGobierno.length * 0.8)
    throw new Error(`respuesta incompleta de Wikidata: ${itemDe.size} países y ${conJefe} con jefes de ${conGobierno.length}`);

  const avisos: Aviso[] = [];
  const desfasados: Aviso[] = [];
  for (const pais of conGobierno) {
    const item = itemDe.get(pais.iso);
    if (!item) {
      avisos.push({ iso: pais.iso, pais: pais.nombre, texto: "No encuentro el país en Wikidata." });
      continue;
    }
    const nuestros = new Set(
      [...pais.gobierno!.lideres, ...(pais.gobierno!.ministros ?? [])].flatMap((c) =>
        c.wiki && qids.has(c.wiki) ? [qids.get(c.wiki)!] : [],
      ),
    );
    for (const prop of ["P35", "P6"]) {
      let filas = filasJefes.filter((f) => qid(f.c.value) === item && f.prop.value.endsWith(prop));
      // Como en los valores "truthy": si hay alguno preferente, solo cuentan los preferentes.
      if (filas.some((f) => f.rank.value.endsWith("PreferredRank")))
        filas = filas.filter((f) => f.rank.value.endsWith("PreferredRank"));
      for (const f of filas) {
        const h = qid(f.h.value);
        if (nuestros.has(h) || h in ignorar.jefes) continue;
        const que = prop === "P35" ? "jefe de Estado" : "jefe de Gobierno";
        // Si Wikidata da a alguien que empezó antes que nuestro titular del mismo cargo,
        // es Wikidata la que va con retraso: no es un aviso.
        const mismos = pais.gobierno!.lideres.filter((c) => esJefe(c, prop));
        const nuestroDesde = mismos.map((c) => c.desde ?? "").sort().at(-1) ?? "";
        const suInicio = f.ini?.value.slice(0, 10) ?? "";
        if (suInicio && nuestroDesde && suInicio < nuestroDesde) {
          desfasados.push({ iso: pais.iso, pais: pais.nombre, texto: `${que}: ${f.hLabel.value} (desde ${suInicio})` });
          continue;
        }
        avisos.push({
          iso: pais.iso,
          pais: pais.nombre,
          texto: `Wikidata da como ${que} a **${f.hLabel.value}** ([${h}](https://www.wikidata.org/wiki/${h})), que no está en la ficha.`,
        });
      }
    }
  }

  // Fallecidos.
  const todos = [...new Set(qids.values())];
  for (let i = 0; i < todos.length; i += 200) {
    const valores = todos.slice(i, i + 200).map((q) => `wd:${q}`).join(" ");
    const filas = await sparql(`SELECT ?p ?d WHERE { VALUES ?p { ${valores} } ?p wdt:P570 ?d . }`);
    for (const f of filas) {
      const q = qid(f.p.value);
      for (const { pais, c } of personas.filter(({ c }) => c.wiki && qids.get(c.wiki) === q))
        avisos.push({
          iso: pais.iso,
          pais: pais.nombre,
          texto: `Wikidata da por fallecido a **${c.nombre}** (${c.cargo}) el ${f.d.value.slice(0, 10)}.`,
        });
    }
  }
  return { avisos, sinWiki, desfasados };
}

function informe(avisos: Aviso[], sinWiki: string[], desfasados: Aviso[]): string {
  const hoy = new Date().toISOString().slice(0, 10);
  const l: string[] = [];
  l.push(avisos.length ? `AVISOS: ${avisos.length}` : "SIN AVISOS");
  l.push("", `Comprobación del ${hoy} contra Wikidata. Revisar a mano antes de cambiar nada: Wikidata también se equivoca o va con retraso.`, "");
  let ultimo = "";
  for (const a of [...avisos].sort((x, y) => x.pais.localeCompare(y.pais, "es"))) {
    if (a.pais !== ultimo) l.push(`### ${a.pais} (\`${a.iso}\`)`);
    ultimo = a.pais;
    l.push(`- ${a.texto}`);
  }
  if (desfasados.length) {
    l.push("", "<details><summary>Wikidata va por detrás de la ficha (no requiere nada)</summary>", "");
    for (const d of desfasados) l.push(`- ${d.pais}: ${d.texto}`);
    l.push("", "</details>");
  }
  if (sinWiki.length) {
    l.push("", "<details><summary>Enlaces de Wikipedia que no llevan a un elemento de Wikidata</summary>", "");
    for (const s of sinWiki) l.push(`- ${s}`);
    l.push("", "</details>");
  }
  l.push(
    "",
    "Los datos están en `herramientas/paises/gobiernos-*.json`; tras corregirlos, `python3 herramientas/paises/construir.py`. " +
      "Un falso positivo se silencia en `herramientas/paises/comprobacion-ignorar.json`.",
  );
  return l.join("\n") + "\n";
}

export function informeFallido(e: unknown): string {
  return `NO COMPROBADO\n\nWikidata o Wikipedia no han respondido, así que no se sabe si algún Gobierno ha cambiado.\n\n- ${e instanceof Error ? e.message : String(e)}\n`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const texto = await comprobar().then(({ avisos, sinWiki, desfasados }) => informe(avisos, sinWiki, desfasados), informeFallido);
  if (process.argv[2]) writeFileSync(process.argv[2], texto);
  else process.stdout.write(texto);
}
