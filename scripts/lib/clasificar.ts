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
    `protest* | strike | strikes | striking | walkout* | rally | rallies | demonstrat* | marches | marched | marcher* | sit in | general strike | walkout | vigil* | protesta* | manifestacion* |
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

const GRAVEDAD: Categoria[] = ["masacre", "aereo", "explosion", "combate", "ataque", "disturbios", "detencion", "protesta", "diplomacia"];

/** Categorías que confirma el titular, de más a menos grave. */
export function categoriasDelTitular(titulo: string): Categoria[] {
  const t = normalizar(titulo);
  return GRAVEDAD.filter((c) => VOCABULARIO[c].test(t));
}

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
  const confirmadas = categoriasDelTitular(titulo);
  return confirmadas.includes(cat) ? cat : (confirmadas[0] ?? null);
}
