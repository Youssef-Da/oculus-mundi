import type { Categoria } from "../../src/types";

/**
 * Comprobación de las categorías de GDELT con el titular.
 *
 * GDELT codifica con CAMEO cada artículo de forma automática y se equivoca mucho: un barco en llamas
 * sale como «combate», una votación en el Congreso como «detención», una pintora como «ataque».
 * Aquí el titular (sacado de la URL) tiene que confirmar la categoría con su vocabulario. Si confirma
 * otra, se reclasifica; si no confirma ninguna, el evento se descarta.
 */

/** Minúsculas, sin tildes y con guiones como espacios, para buscar palabras completas. */
export const normalizar = (s: string) =>
  ` ${s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")} `;

/** Expresión de palabras completas; un `*` al final de una palabra admite cualquier terminación (attack* → attacks, attacked). */
function palabras(lista: string): RegExp {
  const alt = lista
    .split("|")
    .map((frase) =>
      frase
        .trim()
        .split(/\s+/)
        .map((w) => (w.endsWith("*") ? `${normalizar(w.slice(0, -1)).trim()}\\p{L}*` : normalizar(w).trim()))
        .join(" "),
    )
    .filter(Boolean);
  return new RegExp(` (?:${alt.join("|")}) `, "u");
}

const VOCABULARIO: Record<Categoria, RegExp> = {
  ciberataque: palabras(
    `cyberattack* | cyber attack* | cyber assault* | cyberassault* | hack | hacks | hacked | hacker* | hacking | ransomware | ddos | malware |
     data breach* | cyber espionage | ciberataque* | ataque informatico | ataques informaticos | ciberdelincuente* | hackeo* | hackea* |
     ataque hacker | jaqueo* | filtracion masiva | ciberespionaje | ciberseguridad | cyberattaque* | piratage* | pirate* informatique* |
     cyberangriff* | hackerangriff* | cyberattacco | attacco informatico | attacchi informatici | attacco hacker | ataque cibernetico |
     ataque informatico | cyberaanval* | hackers | dataangrep | cyberangreb | it angrep | it attack | cyberattacken`,
  ),
  politica: palabras(
    `corruption | corrupt | bribe* | bribery | embezzl* | money laundering | indict* | supreme court | prosecutor* |
     election* | snap poll | parliament* | government | prime minister | minister | ministers | resign* | no confidence | amnesty | pardon* |
     exile | coalition | referendum | far right | far left | impeach* |
     corrupcion | corrupt* | soborno* | cohecho | malversacion | blanqueo | imputad* | tribunal supremo |
     tribunal constitucional | audiencia nacional | fiscalia | elecciones | electoral* | comicios | parlamento | congreso | senado |
     gobierno | primer ministro | primera ministra | ministro | ministra | dimision* | dimite | mocion de censura | amnistia | indulto* |
     exilio | coalicion | investidura | presupuestos | referendum | ultraderecha | extrema derecha | puigdemont | junts | generalitat |
     moncloa | feijoo | abascal | sanchez | macron | le pen | bardella | melenchon | meloni | merz | starmer | farage | orban | fico |
     wilders | tusk | erdogan | putin | zelensky | netanyahu | trump |
     pots de vin | detournement | cour de cassation | elections | legislatives | presidentielle* | assemblee nationale |
     gouvernement | premier ministre | ministre | demission* | motion de censure | amnistie | extreme droite |
     corruzione | tangent* | elezioni | governo | dimission* | sfiducia |
     korruption | bestechung | wahlen | bundestag | regierung | rucktritt | misstrauensvotum |
     corrupcao | eleicoes | governo | renuncia | corruptie | verkiezingen | regering | kabinet | ontslag |
     valet | valget | regeringen | regjeringen | riksdagen | folketinget | stortinget`,
  ),
  masacre: palabras(`massacre* | mass killing* | mass grave* | genocid* | masacre* | matanza* | fosa comun | fosas comunes | massacre | carnage`),
  aereo: palabras(
    `airstrike* | air strike* | air raid* | strike | strikes | drone* | missile strike* | missile attack* | missiles hit | rocket attack* | rocket fire | rockets fired |
     bombardment | bombed | bombing raid* | warplane* | fighter jet* | bombardeo* | bombardea* | ataque aereo | ataques aereos | dron | drones |
     misil* | cohete* | frappe* aerienne* | raid* aerien* | bombardement* | luftangriff*`,
  ),
  explosion: palabras(
    `explosion* | explosive* | blast* | bomb | bombs | bombing* | car bomb* | suicide bomb* | ied | ieds | landmine* | grenade* |
     explosion | explosivo* | bomba | bombas | coche bomba | atentado* | mina antipersona | granada* | attentat* | explosion*`,
  ),
  combate: palabras(
    `clash* | fighting | fighters | battlefield | offensive | counteroffensive | troops | soldier* | militant* | insurgen* | rebel* | militia* |
     jihadist* | paramilitar* | shell | shells | shelling | shelled | artillery | front line* | frontline* | gunfight* | firefight* | armed group* |
     military operation* | ceasefire violation* | enfrentamiento* | ofensiva* | tropas | soldado* | milicia* | rebelde* | insurgente* |
     yihadista* | guerrilla* | ejercito | artilleria | affrontement* | combats | armee`,
  ),
  ataque: palabras(
    `attack* | gunm* | shooting* | shot dead | gunned down | gunfire | stabb* | ambush* | assassinat* | kidnap* | abduct* | hostage* |
     killed by | kills | killed | killing* | dead | wounded | injured | casualties | death toll | lynch* | raid on | stormed | settler* attack* | ataque* | atac* | tiroteo* | tirotea* | disparo* | emboscada* | asesinad* |
     asesinato* | muertos | muerto | heridos | secuestr* | rehen* | apunal* | sicario* | agresion* | attaque* | fusillade* | enleve*`,
  ),
  disturbios: palabras(`riot* | unrest | looting | looted | clashes with police | street battles | disturbio* | saqueo* | revuelta* | emeute*`),
  detencion: palabras(
    `arrest* | detain* | detention* | jail* | imprison* | custody | crackdown* | round* up | raid* | extradit* | sentenced | detenid* |
     detencion* | arrest* | encarcel* | prision | redada* | represion | interpel* | garde a vue`,
  ),
  protesta: palabras(
    `protest* | strike | strikes | striking | walkout* | rally | rallies | demonstration* | demonstrator* | marched | marchers | sit in | general strike | walkout | vigil | vigils | protesta* | manifestacion* |
     manifestante* | concentracion* | marchas | marcharon | huelga* | cacerolada* | manifestation* | manifestant* | greve*`,
  ),
  diplomacia: palabras(
    `embass* | ambassador* | consulate* | diplomat* | envoy* | peace talks | negotiations | negotiators | ceasefire* | truce* | peace deal* | peace plan* |
     peace agreement* | summit* | sanction* | recognition of independence | diplomatic relations | normaliz* | normalis* | mediat* | prisoner swap* |
     prisoner exchange* | hostage deal* | foreign minister* | state visit* | treaty | treaties | humanitarian aid | aid convoy* |
     embajad* | embajador* | consulado* | diplomati* | enviado especial | negociaciones de paz | alto el fuego | tregua* | acuerdo de paz |
     plan de paz | cumbre* | sancion* | relaciones diplomaticas | mediacion* | canje* | intercambio de prisioneros | canciller* | visita oficial |
     tratado* | ayuda humanitaria | ambassade* | pourparlers | cessez le feu`,
  ),
};

/**
 * Contexto político o armado. Fuera de las zonas que vigila el radar, un ataque o una detención
 * solo se muestra si el titular lo tiene: si no, son sucesos locales (un atraco, un juicio).
 */
const CONTEXTO = palabras(
  `army | military | soldier* | troops | militant* | militia* | rebel* | insurgen* | jihadist* | terror* | islamic state | isis | al shabaab |
   boko haram | taliban | hamas | hezbollah | houthi* | cartel* | gang | gangs | gangster* | mafia* | clan | narco* | paramilitar* | guerrilla* |
   bandit* | security forces | police crackdown | riot police | protester* | demonstrator* | activist* | journalist* | reporter* | dissident* |
   opposition | regime | junta | coup | government | minister* | president* | parliament* | election* | settler* | occupation | occupied |
   palestin* | israel* | refugee* | displaced | civilians | war | border guard* | spy | spies | espionage | treason | political prisoner* |
   ejercito | militar* | soldado* | milicia* | rebelde* | terroris* | banda* | pandilla* | mara | maras | sicario* | narcotrafic* | carteles |
   fuerzas de seguridad | manifestante* | activista* | periodista* | opositor* | oposicion | regimen | golpe de estado | gobierno |
   ministro* | presidente* | colono* | ocupacion | refugiado* | desplazado* | civiles | guerra | espionaje`,
);

/** Sucesos que no son del radar aunque traigan palabras violentas («fire department», «crash»). */
const DESCARTE = palabras(
  `fire department | firefighter* | house fire | apartment fire | wildfire* | crash* | collision | car accident* | road accident* |
   drowned | speeding | pedestrian* | hit and run | road | highway | weather | storm warning | earthquake | recipe* | review | trailer | box office | album | concert | festival | tournament |
   season | stock* | shares | cancer | illness | disease | combative | anniversary | joke* | wife | fighting for life | fights for life | earnings | dog | cat | zoo | wedding | incendio domestico | accidente de trafico | choque frontal`,
);

/** Categorías que puede confirmar un titular, de más a menos grave. «politica» solo se usa con las noticias de prensa. */
const GRAVEDAD: Categoria[] = ["masacre", "aereo", "explosion", "combate", "ciberataque", "ataque", "disturbios", "detencion", "protesta", "diplomacia"];

/** Categorías que confirma el titular, de más a menos grave. */
export function categoriasDelTitular(titulo: string): Categoria[] {
  const t = normalizar(titulo);
  // Un ciberataque no es un ataque armado («ataque informático», «hackers attack»).
  if (VOCABULARIO.ciberataque.test(t)) return ["ciberataque"];
  return GRAVEDAD.filter((c) => VOCABULARIO[c].test(t));
}

const HUELGA = / (?:strikes?|striking)(?= )/g;
/** «Strike» es huelga con vocabulario laboral; si no, un ataque (Russian strikes, drone strike). */
const LABORAL = palabras(
  `worker* | union* | staff | employee* | teacher* | nurse* | doctor* | driver* | pilot* | rail | train* | railway* | port | dock* | pay | wage* |
   pension* | salary | salaries | general strike | hunger strike | kindergarten | student* | farmer* | miner* | postal | transport`,
);

/**
 * Deshace el doble sentido de «strike»: protesta solo si el titular habla de trabajo o tiene otra palabra de protesta,
 * y bombardeo solo si no es una huelga. Una protesta contra un bombardeo («rally against US strikes») es una protesta.
 */
function sinAmbiguedad(cats: Categoria[], t: string): Categoria[] {
  const resto = t.replace(HUELGA, " ");
  const protesta = VOCABULARIO.protesta.test(resto);
  if (protesta && cats.includes("aereo")) return cats.filter((c) => c !== "aereo");
  if (!cats.includes("protesta") || protesta) return cats;
  // Solo «strike(s)» o «striking»: huelga o ataque según el resto del titular.
  const huelga = LABORAL.test(t) && !VOCABULARIO.aereo.test(resto);
  return cats.filter((c) => c !== (huelga ? "aereo" : "protesta"));
}

const VIOLENCIA = new Set<Categoria>(["masacre", "aereo", "explosion", "combate", "ataque", "detencion"]);
/**
 * Categoría de una noticia de prensa por su titular, o null si no es del radar.
 * Además de las de los eventos, «politica» (gobiernos, elecciones, tribunales, corrupción). Un hecho violento fuera de una
 * guerra necesita contexto político o armado, como los eventos. «Strike» sola es una huelga si el titular habla de protesta.
 */
export function categoriaDePrensa(titulo: string, enGuerra: boolean): Categoria | null {
  const t = normalizar(titulo);
  if (DESCARTE.test(t)) return null;
  const cats = sinAmbiguedad(categoriasDelTitular(titulo), t);
  const [primera] = cats;
  if (primera && VIOLENCIA.has(primera) && !enGuerra && !tieneContexto(titulo)) {
    // Violencia sin contexto (un suceso local): solo vale si además es una protesta o unos disturbios.
    return cats.find((c) => c === "protesta" || c === "disturbios") ?? null;
  }
  if (primera) return primera;
  return VOCABULARIO.politica.test(t) ? "politica" : null;
}

/**
 * «US strikes on Cuba» contado desde Wisconsin no es un bombardeo en Wisconsin: los bombardeos que GDELT o la prensa sitúan en
 * Estados Unidos son reacciones a los que lanza fuera, y salen como política.
 */
export const segunPais = (cat: Categoria, pais: string | null): Categoria => (cat === "aereo" && pais === "us" ? "politica" : cat);

export const tieneContexto = (titulo: string) => CONTEXTO.test(normalizar(titulo));

/**
 * Categoría final de un evento, o null si no se debe mostrar.
 * - Sin titular legible se queda la de GDELT (quien llama decide si lo acepta: dentro de una guerra, sí).
 * - Con titular: la de GDELT si el titular la confirma; si no, la más grave que confirme; si ninguna, fuera.
 */
export function clasificar(cat: Categoria, titulo: string | null): Categoria | null {
  if (!titulo) return cat === "diplomacia" ? null : cat;
  const t = normalizar(titulo);
  if (DESCARTE.test(t)) return null;
  const confirmadas = sinAmbiguedad(categoriasDelTitular(titulo), t);
  return confirmadas.includes(cat) ? cat : (confirmadas[0] ?? null);
}
