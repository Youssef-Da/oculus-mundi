import type * as maplibregl from "maplibre-gl";
import { type Barco, barcosBaltico } from "./lib/ais";
import {
  alternarCapa, colorRecurso, type Ficha, fichaAviso, fichaAvion, fichaBarco, fichaCable, fichaCielo, fichaDisputa, fichaEstrecho, fichaIncidente, fichaRecursos, fichaSanciones,
  hashCapas, SANCIONES,
} from "./lib/capas";
import { cargar, conMemoria } from "./lib/datos";
import { type Cables, colorearPaises, type Disputas, enCapas, ponerAire, ponerBarcos, ponerCables, ponerDisputas, verCapas } from "./mapa-capas";
import type { Aire, CapaId, Estrechos, Incidente, PropiedadesCable, PropiedadesDisputa, Recurso, Sanciones, Transitos } from "./types";
import { renderCapas } from "./ui/capas";
import { TIPOS_REGION } from "./ui/pais";

/** Cada cuánto se piden las posiciones de los barcos con la capa encendida. */
const BARCOS_MS = 60_000;

export interface EntornoCapas {
  hoja: HTMLElement;
  insignia: HTMLElement;
  conMapa: (f: (map: maplibregl.Map) => void) => void;
  nombrePais: (iso: string) => string;
  /** Lleva al mapa los contornos de los países; false si no se han podido descargar. */
  contornos: () => Promise<boolean>;
  /** Enseña una ficha en el panel; `lugar` es donde se ha pulsado. */
  abrir: (f: Ficha, lugar: maplibregl.LngLat) => void;
  /** Han cambiado las capas encendidas: la dirección de la página y lo que se ve debajo dependen de ellas. */
  alCambiar: () => void;
}

/** Estado y datos de las capas geopolíticas. Nada se descarga hasta que se enciende la capa que lo usa. */
export function crearCapas(e: EntornoCapas) {
  let activas: ReadonlySet<CapaId> = new Set();
  let recurso = "petroleo";
  let conSucesos = false;
  let barcos: Barco[] | null = [];
  let reloj = 0;
  const cargando = new Set<CapaId>();
  const fallo = new Set<CapaId>();

  const fijo = conMemoria((ruta) => cargar<unknown>(ruta));
  let vivo = conMemoria((ruta) => cargar<unknown>(ruta));
  const de = <T>(ruta: string) => (ruta.startsWith("live/") ? vivo : fijo)(ruta) as Promise<T | null>;

  const datos: { incidentes: Incidente[]; estrechos: Estrechos | null; transitos: Transitos | null; sanciones: Sanciones | null; recursos: Recurso[] | null; aire: Aire | null } = {
    incidentes: [], estrechos: null, transitos: null, sanciones: null, recursos: null, aire: null,
  };

  const pintar = () => {
    e.insignia.textContent = activas.size ? String(activas.size) : "";
    renderCapas(e.hoja, {
      activas, recurso, conSucesos, cargando, fallo, recursos: datos.recursos, aire: datos.aire, barcos: barcos && barcos.length, now: new Date(), nombrePais: e.nombrePais,
      onCapa: (id) => poner(alternarCapa(activas, id)),
      onRecurso: (id) => poner(activas, id),
      onSucesos: (ver) => {
        conSucesos = ver;
        pintar();
        e.alCambiar();
      },
    });
  };

  const colorear = () => {
    const colores = new Map<string, string>();
    if (activas.has("sanciones")) for (const [iso, s] of Object.entries(datos.sanciones?.paises ?? {})) colores.set(iso, SANCIONES.find((n) => n.id === s.nivel)!.color);
    const r = activas.has("recursos") ? datos.recursos?.find((x) => x.id === recurso) : undefined;
    if (r) for (const [iso, v] of Object.entries(r.valores)) colores.set(iso, colorRecurso(r.clase, v));
    e.conMapa((map) => colorearPaises(map, colores));
  };

  const leerBarcos = async () => {
    if (document.hidden) return;
    barcos = await barcosBaltico();
    if (!activas.has("trafico")) return;
    e.conMapa((map) => ponerBarcos(map, barcos ?? []));
    pintar();
  };

  /** Descarga lo de cada capa y lo lleva al mapa. false si falta lo imprescindible. */
  const CARGAR: Record<CapaId, () => Promise<boolean>> = {
    async cables() {
      const [cables, incidentes, estrechos, transitos] = await Promise.all([
        de<Cables>("capas/cables.geojson"), de<Incidente[]>("capas/incidentes.json"), de<Estrechos>("capas/estrechos.json"), de<Transitos>("live/capas/transitos.json"),
      ]);
      if (!cables || !incidentes || !estrechos) return false;
      Object.assign(datos, { incidentes, estrechos, transitos });
      e.conMapa((map) => ponerCables(map, cables, incidentes, estrechos.estrechos));
      return true;
    },
    async fronteras() {
      const d = await de<Disputas>("capas/disputas.geojson");
      if (d) e.conMapa((map) => ponerDisputas(map, d));
      return d !== null;
    },
    async sanciones() {
      datos.sanciones = await de<Sanciones>("live/capas/sanciones.json");
      return datos.sanciones !== null;
    },
    async recursos() {
      datos.recursos = await de<Recurso[]>("capas/recursos.json");
      if (datos.recursos && !datos.recursos.some((r) => r.id === recurso)) recurso = datos.recursos[0].id;
      return datos.recursos !== null;
    },
    async trafico() {
      const aire = await de<Aire>("live/capas/aire.json");
      datos.aire = aire;
      if (aire) e.conMapa((map) => ponerAire(map, aire));
      return aire !== null;
    },
  };

  const cargarCapa = async (id: CapaId) => {
    cargando.add(id);
    fallo.delete(id);
    const [datosBien, contornosBien] = await Promise.all([CARGAR[id](), id === "cables" || id === "fronteras" || e.contornos()]);
    const bien = datosBien && contornosBien;
    cargando.delete(id);
    if (!bien) fallo.add(id);
    colorear();
    pintar();
    if (id === "recursos") e.alCambiar();
  };

  const poner = (nuevas: ReadonlySet<CapaId>, otroRecurso?: string) => {
    const encendidas = [...nuevas].filter((id) => !activas.has(id));
    activas = nuevas;
    if (otroRecurso) recurso = otroRecurso;
    for (const id of encendidas) void cargarCapa(id);
    clearInterval(reloj);
    if (activas.has("trafico")) {
      reloj = window.setInterval(() => void leerBarcos(), BARCOS_MS);
      if (encendidas.includes("trafico")) void leerBarcos();
    }
    colorear();
    e.conMapa((map) => verCapas(map, activas));
    pintar();
    e.alCambiar();
  };

  /** Ficha de lo que hay bajo el puntero; null si no hay nada o no tiene ficha. */
  const fichaDe = (toque: NonNullable<ReturnType<typeof enCapas>>): Ficha | null => {
    const { capa, props } = toque;
    const i = Number(props.i);
    const now = new Date();
    switch (capa) {
      case "g-cables":
      case "g-cables-esquema":
        return fichaCable(props as unknown as PropiedadesCable, datos.incidentes);
      case "g-incidentes":
        return datos.incidentes[i] ? fichaIncidente(datos.incidentes[i]) : null;
      case "g-estrechos":
      case "g-estrechos-nombre":
        return datos.estrechos?.estrechos[i] ? fichaEstrecho(datos.estrechos.estrechos[i], datos.estrechos, datos.transitos) : null;
      case "g-aviones": {
        const a = datos.aire?.militares[i];
        return a && datos.aire?.hora ? fichaAvion(a, a.pais && e.nombrePais(a.pais), datos.aire.hora, now) : null;
      }
      case "g-cielos": {
        const c = datos.aire?.cielos[i];
        return c && datos.aire?.hora ? fichaCielo(c, datos.aire.hora, now) : null;
      }
      case "g-barcos":
        return barcos?.[i] ? fichaBarco(barcos[i]) : null;
      case "g-avisos": {
        const iso = String(props.iso);
        return fichaAviso(e.nombrePais(iso), datos.aire?.avisos.filter((a) => a.paises.includes(iso)) ?? []);
      }
      case "g-paises": {
        const iso = String(props.iso);
        return activas.has("sanciones") ? datos.sanciones && fichaSanciones(iso, e.nombrePais(iso), datos.sanciones) : datos.recursos && fichaRecursos(iso, e.nombrePais(iso), datos.recursos, recurso);
      }
      default:
        return null;
    }
  };

  return {
    poner,
    pintar,
    hash: () => hashCapas(activas, recurso),
    /** ¿Hay que quitar de en medio los sucesos y las zonas? */
    tapan: () => activas.size > 0 && !conSucesos,
    /** Abre la ficha de lo pulsado. false si no había nada de las capas. */
    async pulsar(map: maplibregl.Map, punto: { x: number; y: number }): Promise<boolean> {
      const toque = activas.size ? enCapas(map, punto) : null;
      if (!toque) return false;
      const lugar = map.unproject([punto.x, punto.y]);
      if (toque.capa === "g-disputas" || toque.capa === "g-disputas-punto") {
        // El mapa entrega listas como texto y parte las geometrías: la ficha sale del original.
        const d = (await de<Disputas>("capas/disputas.geojson"))?.features.find((f) => f.properties.id === toque.props.id)?.properties as PropiedadesDisputa | undefined;
        if (!d) return false;
        const tipo = d.tipo === "maritima" ? "Islas y aguas en disputa" : (TIPOS_REGION.find((t) => t.id === d.tipo)?.nombre ?? "Disputa");
        e.abrir(fichaDisputa(d, tipo), lugar);
        return true;
      }
      const f = fichaDe(toque);
      if (f) e.abrir(f, lugar);
      return f !== null;
    },
    /** Han llegado datos nuevos: los que se actualizan solos se vuelven a pedir. */
    refrescar() {
      vivo = conMemoria((ruta) => cargar<unknown>(ruta));
      for (const id of activas) if (id !== "fronteras" && id !== "recursos") void cargarCapa(id);
    },
  };
}
export type Capas = ReturnType<typeof crearCapas>;
