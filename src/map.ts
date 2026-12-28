import * as maplibregl from "maplibre-gl";
import type { GeoJSONSource, Map as MapaML } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { CATEGORIAS } from "./lib/categorias";
import { agruparPorPunto } from "./lib/filtros";
import { expresionNombres, type LugarPalestino } from "./lib/nombres";
import { enCapas, prepararCapasGeo } from "./mapa-capas";
import { activarMarcadores } from "./marcadores";
import type { Conflicto, Evento, Frente, Pais, PasoFrente, Zonas, ZonasPais } from "./types";
import { COLOR_TIPO } from "./ui/pais";

// MapLibre 6 carga su worker desde un fichero aparte: Vite lo publica y aquí se indica su URL.
maplibregl.setWorkerUrl(workerUrl);

const ESTILO = "https://tiles.openfreemap.org/styles/dark";
const SATELITE = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2023_3857/default/g/{z}/{y}/{x}.jpg";
const ATRIBUCION_SATELITE =
  '<a href="https://s2maps.eu" target="_blank" rel="noopener">Sentinel-2 cloudless</a> de EOX IT Services GmbH (datos de Copernicus Sentinel 2023)';
const ROJO = "#ff3b2f";
const reducirMovimiento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const VISTA_INICIAL = { center: [24, 34] as [number, number], zoom: () => (innerWidth < 768 ? 1.15 : 1.9) };

/** Rellenos del estilo vectorial que taparían el satélite. */
const RELLENOS = /^(water|landcover_|landuse_|building|aeroway-area|road_area_pier)/;

/** Convierte el estilo oscuro de OpenFreeMap en una capa de fronteras y nombres sobre el satélite. */
function prepararBase(map: MapaML, lugares: LugarPalestino[]) {
  const estilo = map.getStyle();
  const primera = estilo.layers.find((l) => l.id !== "background")?.id;
  map.addSource("satelite", { type: "raster", tiles: [SATELITE], tileSize: 256, maxzoom: 14, attribution: ATRIBUCION_SATELITE });
  map.addLayer({ id: "satelite", type: "raster", source: "satelite", paint: { "raster-saturation": -0.15, "raster-contrast": 0.08 } }, primera);
  map.setPaintProperty("background", "background-color", "#04070b");
  const nombres = expresionNombres(lugares);
  for (const capa of estilo.layers) {
    if (RELLENOS.test(capa.id) && capa.type === "fill") map.setLayoutProperty(capa.id, "visibility", "none");
    else if (capa.type === "line" && capa.id.startsWith("highway_")) map.setPaintProperty(capa.id, "line-opacity", 0.35);
    else if (capa.type === "line" && /^(railway|waterway|aeroway|road_pier)/.test(capa.id)) map.setLayoutProperty(capa.id, "visibility", "none");
    else if (capa.type === "symbol" && /^(road_oneway|water_name)/.test(capa.id)) map.setLayoutProperty(capa.id, "visibility", "none");
  }
  fronteras(map);
  if (map.getLayer("boundary_state")) map.setPaintProperty("boundary_state", "line-color", "rgba(255,255,255,0.22)");
  for (const capa of estilo.layers) {
    if (capa.type !== "symbol" || !capa.id.startsWith("place_")) continue;
    map.setLayoutProperty(capa.id, "text-field", nombres);
    map.setPaintProperty(capa.id, "text-color", capa.id.startsWith("place_country") ? "#ffffff" : "#e8edf2");
    map.setPaintProperty(capa.id, "text-halo-color", "rgba(0,0,0,0.85)");
    map.setPaintProperty(capa.id, "text-halo-width", 1.4);
  }
}

/**
 * Fronteras entre países, marcadas en todo el mundo: una línea clara sobre un halo oscuro, que se ve igual sobre el
 * desierto que sobre la selva. Las fronteras en disputa, a trazos.
 * De lejos (hasta el zoom 6) se usan las fronteras terrestres de Natural Earth (`fronteras.geojson`): en las teselas de
 * OpenFreeMap algunos tramos de tierra van en el mismo trazo que líneas marítimas (el río Bravo con el golfo de México)
 * y no se pueden separar. De cerca, las de OpenFreeMap, más detalladas.
 */
function fronteras(map: MapaML) {
  const antes = ["boundary_country_z0-4", "boundary_country_z5-"].find((id) => map.getLayer(id));
  for (const id of ["boundary_country_z0-4", "boundary_country_z5-"]) if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", "none");
  const CERCA = 6;
  const ancho = (base: number): maplibregl.ExpressionSpecification => ["interpolate", ["linear"], ["zoom"], 1, base * 0.9, 4, base * 1.3, 8, base * 2, 12, base * 2.6];
  const halo = { "line-color": "rgba(0,0,0,0.6)", "line-width": ancho(3.2), "line-blur": 1.2 };
  const linea = { "line-color": "rgba(255,255,255,0.82)", "line-width": ancho(1.1) };
  const trazos = { "line-color": "rgba(255,255,255,0.7)", "line-width": ancho(1.1), "line-dasharray": [2, 2] };
  const layout = { "line-cap": "round" as const, "line-join": "round" as const };

  map.addSource("fronteras-ne", { type: "geojson", data: `${import.meta.env.BASE_URL}data/fronteras.geojson` });
  const ne = { type: "line" as const, source: "fronteras-ne", maxzoom: CERCA, layout };
  const dudosa: maplibregl.ExpressionSpecification = ["==", ["get", "d"], 1];
  map.addLayer({ ...ne, id: "fronteras-lejos-halo", paint: halo }, antes);
  map.addLayer({ ...ne, id: "fronteras-lejos", filter: ["!", dudosa], paint: linea }, antes);
  map.addLayer({ ...ne, id: "fronteras-lejos-disputa", filter: dudosa, paint: trazos }, antes);
  // Líneas que OpenFreeMap no trae como frontera de país (la de Chipre del Norte): de Natural Earth también de cerca.
  const cerca = { type: "line" as const, source: "fronteras-ne", minzoom: CERCA, layout, filter: ["==", ["get", "c"], 1] as maplibregl.ExpressionSpecification };
  map.addLayer({ ...cerca, id: "fronteras-cerca-halo", paint: halo }, antes);
  map.addLayer({ ...cerca, id: "fronteras-cerca-disputa", paint: trazos }, antes);

  // Sin las reclamaciones de cada país («claimed_by»), que duplicarían las líneas en disputa. Excepción: en OpenMapTiles
  // toda la frontera terrestre de los Países Bajos viene como «en disputa» y reclamada por ellos (por el estuario del
  // Ems); sin esto, la frontera con Alemania y con Bélgica no se dibujaría.
  const normal: maplibregl.ExpressionSpecification = ["in", ["get", "disputed_name"], ["literal", ["Nederland"]]];
  const pais: maplibregl.ExpressionSpecification = ["all", ["==", ["get", "admin_level"], 2], ["any", ["!", ["has", "claimed_by"]], normal]];
  const enDisputa: maplibregl.ExpressionSpecification = ["all", ["==", ["get", "disputed"], 1], ["!", normal]];
  const omt = { type: "line" as const, source: "openmaptiles", "source-layer": "boundary", minzoom: CERCA, layout };
  map.addLayer({ ...omt, id: "fronteras-halo", filter: pais, paint: halo }, antes);
  map.addLayer({ ...omt, id: "fronteras", filter: ["all", pais, ["!", enDisputa]], paint: linea }, antes);
  map.addLayer({ ...omt, id: "fronteras-disputa", filter: ["all", pais, enDisputa], paint: trazos }, antes);
}

type MapaConRotacion = MapaML & { pararRotacion?: () => void; pausas?: Set<string> };

/** Detiene la rotación mientras haya algo abierto (el panel, la ficha de un evento); sigue al cerrarse todo. */
export function pausarRotacion(map: MapaML, pausada: boolean, motivo: "panel" | "ficha" = "panel"): void {
  const pausas = ((map as MapaConRotacion).pausas ??= new Set());
  if (pausada) pausas.add(motivo);
  else pausas.delete(motivo);
}

/** Grados por segundo: la misma vuelta en una pantalla de 60 Hz que en una de 144. */
const GIRO = 1.8;

/** Rotación lenta del globo mientras nadie lo toca; se reanuda tras 20 s de inactividad. */
function rotar(map: MapaML) {
  if (reducirMovimiento()) return;
  let quieto = true;
  let temporizador = 0;
  const parar = () => {
    quieto = false;
    clearTimeout(temporizador);
    temporizador = window.setTimeout(() => (quieto = true), 20_000);
  };
  for (const ev of ["mousedown", "touchstart", "wheel", "dragstart"] as const) map.on(ev, parar);
  map.on("movestart", (e) => {
    if ((e as { originalEvent?: Event }).originalEvent) parar();
  });
  let antes = 0;
  const paso = (t: number) => {
    const dt = Math.min(t - antes, 100);
    antes = t;
    if (quieto && !(map as MapaConRotacion).pausas?.size && map.getZoom() < 3 && !map.isMoving()) {
      const c = map.getCenter();
      map.jumpTo({ center: [c.lng + (GIRO * dt) / 1000, c.lat] });
    }
    requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
  (map as MapaConRotacion).pararRotacion = parar;
}

/** Flecha hacia el norte; la capa la gira según el rumbo del ataque. */
function flecha(): ImageData {
  const lado = 48;
  const c = document.createElement("canvas");
  c.width = c.height = lado;
  const ctx = c.getContext("2d")!;
  const p = new Path2D("M24 5 L38 23 H29 V43 H19 V23 H10 Z");
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#0a0a0a";
  ctx.lineWidth = 6;
  ctx.stroke(p);
  ctx.fillStyle = "#ffffff";
  ctx.fill(p);
  return ctx.getImageData(0, 0, lado, lado);
}

/** Trama rayada para las zonas disputadas. */
function trama(): ImageData {
  const lado = 12;
  const c = document.createElement("canvas");
  c.width = c.height = lado;
  const ctx = c.getContext("2d")!;
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, lado);
  ctx.lineTo(lado, 0);
  ctx.moveTo(-lado / 2, lado / 2);
  ctx.lineTo(lado / 2, -lado / 2);
  ctx.moveTo(lado / 2, lado * 1.5);
  ctx.lineTo(lado * 1.5, lado / 2);
  ctx.stroke();
  return ctx.getImageData(0, 0, lado, lado);
}

export interface Manejadores {
  /** Ids de los grupos del lugar pulsado, del más grave al menos. */
  evento: (ids: string[]) => void;
  conflicto: (id: string) => void;
  /** Pulsación en el nombre o el territorio de un país con ficha. */
  pais: (iso: string) => void;
  /** Pulsación en una capa geopolítica encendida; se cumple con false si allí no había nada que enseñar. */
  capa: (map: MapaML, punto: { x: number; y: number }) => Promise<boolean>;
}

/** Textos de los controles de MapLibre, que por defecto van en inglés. */
const TEXTOS = {
  "Map.Title": "Mapa mundial. Flechas para moverlo, más y menos para acercar y alejar",
  "NavigationControl.ZoomIn": "Acercar",
  "NavigationControl.ZoomOut": "Alejar",
  "Popup.Close": "Cerrar la ficha",
  "AttributionControl.ToggleAttribution": "Mostrar las fuentes del mapa",
};
/** Si el estilo del mapa no ha llegado en este tiempo, se avisa. */
const ESPERA_MAPA = 20_000;

/** ¿Puede este navegador dibujar el mapa? */
function hayWebGL(): boolean {
  return document.createElement("canvas").getContext("webgl2") !== null;
}

/**
 * Crea el globo. La promesa se cumple con las capas listas; si no se puede (sin WebGL o sin servidor de mapas), se llama
 * a `alFallar` y el resto de la web sigue funcionando. Un mapa que tarda pero llega retira el aviso con `alFallar(null)`.
 */
export function createMap(container: HTMLElement, lugares: Promise<LugarPalestino[]>, on: Manejadores, alFallar: (motivo: string | null) => void): Promise<MapaML> {
  if (!hayWebGL()) {
    alFallar("Este navegador no puede dibujar el mapa: necesita WebGL 2. Las alertas, las noticias y las fichas sí funcionan.");
    return new Promise(() => {});
  }
  const map = new maplibregl.Map({
    container,
    style: ESTILO,
    center: VISTA_INICIAL.center,
    zoom: VISTA_INICIAL.zoom(),
    minZoom: 0.8,
    maxZoom: 15,
    maxPitch: 0,
    attributionControl: false,
    locale: TEXTOS,
  });
  map.addControl(new maplibregl.AttributionControl({ compact: false, customAttribution: "Eventos: GDELT Project · Noticias: medios de confianza" }), "bottom-left");
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
  return new Promise((resolve) => {
    const reloj = window.setTimeout(() => alFallar("El mapa está tardando en llegar. Compruebe la conexión; las alertas y las noticias sí funcionan."), ESPERA_MAPA);
    let preparado = false;
    map.on("style.load", async () => {
      // El estilo de OpenFreeMap pide un punto para las ciudades que no está entre sus iconos: se le da uno invisible.
      if (!map.hasImage("circle-11")) map.addImage("circle-11", new ImageData(1, 1));
      // Al recuperar el contexto gráfico (tras suspender el equipo), MapLibre restaura solo las capas y vuelve a avisar.
      if (preparado) {
        if (!map.hasImage("trama-disputada")) map.addImage("trama-disputada", trama());
        if (!map.hasImage("flecha-ataque")) map.addImage("flecha-ataque", flecha(), { pixelRatio: 2 });
        return;
      }
      preparado = true;
      const nombres = await lugares;
      clearTimeout(reloj);
      alFallar(null);
      map.setProjection({ type: "globe" });
      map.setSky({
        "sky-color": "#ff2a1a",
        "horizon-color": "#ff5a3a",
        "fog-color": "#3a0804",
        "sky-horizon-blend": 0.9,
        "horizon-fog-blend": 0.6,
        "fog-ground-blend": 0.9,
        "atmosphere-blend": 0,
      });
      prepararBase(map, nombres);
      map.addImage("trama-disputada", trama());
      map.addImage("flecha-ataque", flecha(), { pixelRatio: 2 });
      activarMarcadores(map);
      prepararCapas(map, on);
      prepararCapasGeo(map);
      rotar(map);
      resolve(map);
    });
  });
}

const vacio = { type: "FeatureCollection" as const, features: [] };

/** Países con ficha; los rellena main.ts. Sirve para saber si un clic cae en uno. */
export const PAISES_CON_FICHA = new Set<string>();

const ETIQUETAS_PAIS = ["place_country_major", "place_country_minor", "place_country_other"];

function prepararCapas(map: MapaML, on: Manejadores) {
  // Contorno de todos los países con ficha: invisible, solo para pulsar en ellos.
  map.addSource("paises-toque", { type: "geojson", data: vacio });
  map.addLayer({ id: "paises-toque", type: "fill", source: "paises-toque", paint: { "fill-color": "#000000", "fill-opacity": 0 } });
  // Regiones del país abierto.
  map.addSource("pais", { type: "geojson", data: vacio });
  const colorTipo = ["match", ["get", "tipo"], ...[...COLOR_TIPO].flat(), "#888888"] as unknown as maplibregl.ExpressionSpecification;
  map.addLayer({
    id: "pais-relleno",
    type: "fill",
    source: "pais",
    paint: { "fill-color": colorTipo, "fill-opacity": ["case", ["==", ["get", "tipo"], "estado"], 0.07, 0.42] },
  });
  map.addLayer({
    id: "pais-reclamada",
    type: "fill",
    source: "pais",
    filter: ["==", ["get", "tipo"], "disputada"],
    paint: { "fill-pattern": "trama-disputada", "fill-opacity": 0.6 },
  });
  map.addLayer({
    id: "pais-borde",
    type: "line",
    source: "pais",
    paint: { "line-color": colorTipo, "line-width": ["case", ["==", ["get", "tipo"], "estado"], 2.4, 1.8], "line-opacity": 0.95 },
  });
  map.addSource("pais-nombres", { type: "geojson", data: vacio });
  map.addLayer({
    id: "pais-nombres",
    type: "symbol",
    source: "pais-nombres",
    layout: {
      "text-field": ["get", "nombre"],
      "text-font": ["Noto Sans Bold"],
      "text-size": 12,
      "text-max-width": 9,
      "text-allow-overlap": false,
    },
    paint: { "text-color": "#ffffff", "text-halo-color": "rgba(0,0,0,0.9)", "text-halo-width": 1.6 },
  });

  map.addSource("zonas", { type: "geojson", data: vacio });
  const activo: maplibregl.ExpressionSpecification = ["boolean", ["get", "activo"], false];
  map.addLayer({
    id: "zonas-relleno",
    type: "fill",
    source: "zonas",
    paint: { "fill-color": ["get", "color"], "fill-opacity": ["case", activo, 0.5, 0.36] },
  });
  map.addLayer({
    id: "zonas-disputadas",
    type: "fill",
    source: "zonas",
    filter: ["==", ["get", "estado"], "disputada"],
    paint: { "fill-pattern": "trama-disputada", "fill-opacity": ["case", activo, 0.9, 0.45] },
  });
  map.addLayer({
    id: "zonas-brillo",
    type: "line",
    source: "zonas",
    paint: { "line-color": ["get", "color"], "line-width": ["case", activo, 9, 6], "line-blur": 6, "line-opacity": 0.55 },
  });
  map.addLayer({
    id: "zonas-borde",
    type: "line",
    source: "zonas",
    paint: { "line-color": ["get", "color"], "line-width": ["case", activo, 2.6, 1.8], "line-opacity": 1 },
  });

  // El frente en una fecha pasada, con el de hoy a trazos para comparar.
  map.addSource("historia", { type: "geojson", data: vacio });
  map.addSource("historia-hoy", { type: "geojson", data: vacio });
  map.addLayer({ id: "historia-relleno", type: "fill", source: "historia", paint: { "fill-color": ["get", "color"], "fill-opacity": 0.55 } });
  map.addLayer({ id: "historia-borde", type: "line", source: "historia", paint: { "line-color": ["get", "color"], "line-width": 2.4 } });
  map.addLayer({
    id: "historia-hoy",
    type: "line",
    source: "historia-hoy",
    paint: { "line-color": "#ffffff", "line-width": 1.4, "line-opacity": 0.85, "line-dasharray": [3, 2] },
  });
  // Direcciones de ataque del conflicto abierto.
  map.addSource("ataques", { type: "geojson", data: vacio });
  map.addLayer({
    id: "ataques",
    type: "symbol",
    source: "ataques",
    minzoom: 5,
    layout: {
      "icon-image": "flecha-ataque",
      "icon-rotate": ["get", "rumbo"],
      "icon-rotation-alignment": "map",
      "icon-size": ["interpolate", ["linear"], ["zoom"], 5, 0.32, 8, 0.8, 11, 1.2],
      "icon-allow-overlap": true,
      "icon-ignore-placement": true,
    },
  });

  map.addSource("eventos", { type: "geojson", data: vacio });
  // Resplandor rojo donde se concentran los eventos.
  map.addLayer({
    id: "eventos-calor",
    type: "heatmap",
    source: "eventos",
    maxzoom: 9,
    paint: {
      "heatmap-weight": ["min", 1, ["/", ["ln", ["+", 1, ["get", "n"]]], 3]],
      "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 1, 0.6, 8, 1.4],
      "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 1, 14, 5, 30, 9, 45],
      "heatmap-color": [
        "interpolate",
        ["linear"],
        ["heatmap-density"],
        0,
        "rgba(255,40,20,0)",
        0.2,
        "rgba(255,40,20,0.18)",
        0.5,
        "rgba(255,50,25,0.38)",
        1,
        "rgba(255,110,60,0.6)",
      ],
      "heatmap-opacity": ["interpolate", ["linear"], ["zoom"], 6, 1, 9, 0],
    },
  });
  // Ondas que laten en los eventos de las últimas 6 h.
  for (const fase of [0, 1]) {
    map.addLayer({
      id: `eventos-onda-${fase}`,
      type: "circle",
      source: "eventos",
      filter: ["<", ["get", "edad_h"], 6],
      paint: {
        "circle-color": "rgba(0,0,0,0)",
        "circle-radius": 6,
        "circle-stroke-color": ROJO,
        "circle-stroke-width": 1.4,
        "circle-stroke-opacity": 0,
        "circle-pitch-alignment": "map",
      },
    });
  }
  map.addLayer({
    id: "eventos-marcas",
    type: "symbol",
    source: "eventos",
    layout: {
      "icon-image": ["concat", "m-", ["coalesce", ["get", "pais"], "xx"], "-", ["get", "cat"]],
      "icon-size": ["interpolate", ["linear"], ["zoom"], 1, 0.55, 4, 0.75, 9, 0.95],
      "icon-anchor": "bottom",
      "icon-padding": 0,
      "icon-allow-overlap": ["step", ["zoom"], false, 10, true],
      "symbol-sort-key": ["get", "prio"],
      "symbol-z-order": "source",
      // Número de eventos del lugar, al lado de la bandera, cuando hay más de uno.
      "text-field": ["case", [">", ["get", "n"], 1], ["to-string", ["get", "n"]], ""],
      "text-font": ["Noto Sans Regular"],
      "text-size": ["interpolate", ["linear"], ["zoom"], 1, 9, 6, 11],
      "text-anchor": "bottom-left",
      "text-offset": ["literal", [0.7, -2.2]],
      "text-allow-overlap": true,
      "text-optional": true,
    },
    paint: {
      "icon-opacity": ["interpolate", ["linear"], ["get", "edad_h"], 0, 1, 72, 0.55],
      "text-color": "#ffffff",
      "text-halo-color": ROJO,
      "text-halo-width": 2.2,
    },
  });

  if (!reducirMovimiento()) {
    // Unos 20 fotogramas por segundo, y solo si hay eventos recientes: cada cambio repinta el globo entero.
    let ultimo = 0;
    const pulso = (t: number) => {
      requestAnimationFrame(pulso);
      if (!(map as MapaConOndas).hayRecientes || t - ultimo < 50) return;
      ultimo = t;
      for (const fase of [0, 1]) {
        const f = ((t + fase * 1200) % 2400) / 2400;
        const id = `eventos-onda-${fase}`;
        map.setPaintProperty(id, "circle-radius", ["interpolate", ["linear"], ["zoom"], 1, 3 + f * 14, 8, 6 + f * 26]);
        map.setPaintProperty(id, "circle-stroke-opacity", 0.85 * (1 - f));
      }
    };
    requestAnimationFrame(pulso);
  }

  // Un solo manejador de clic: primero eventos, después zonas de conflicto.
  map.on("click", async (e) => {
    const caja: [maplibregl.PointLike, maplibregl.PointLike] = [
      [e.point.x - 6, e.point.y - 6],
      [e.point.x + 6, e.point.y + 6],
    ];
    const ev = map.queryRenderedFeatures(caja, { layers: ["eventos-marcas"] })[0];
    if (ev?.properties?.ids) return on.evento(String(ev.properties.ids).split("|"));
    if (enCapas(map, e.point) && (await on.capa(map, e.point))) return;
    const iso = paisEnEtiqueta(map, caja);
    if (iso) return on.pais(iso);
    const zona = map.queryRenderedFeatures(e.point, { layers: ["zonas-relleno"] })[0];
    if (zona?.properties?.conflicto) return on.conflicto(String(zona.properties.conflicto));
    const pais = map.queryRenderedFeatures(e.point, { layers: ["paises-toque"] })[0];
    if (pais?.properties?.iso) on.pais(String(pais.properties.iso));
  });
  // Como mucho una consulta por fotograma: el ratón manda muchos más movimientos.
  let pendiente: maplibregl.MapMouseEvent | null = null;
  map.on("mousemove", (ev) => {
    if (!pendiente) requestAnimationFrame(apuntar);
    pendiente = ev;
  });
  const apuntar = () => {
    const e = pendiente!;
    pendiente = null;
    const caja: [maplibregl.PointLike, maplibregl.PointLike] = [
      [e.point.x - 6, e.point.y - 6],
      [e.point.x + 6, e.point.y + 6],
    ];
    const sobre =
      map.queryRenderedFeatures(e.point, { layers: ["eventos-marcas", "zonas-relleno", "paises-toque"] }).length > 0 || paisEnEtiqueta(map, caja) !== null || enCapas(map, e.point) !== null;
    map.getCanvas().style.cursor = sobre ? "pointer" : "";
  };
}

/** ISO del país con ficha cuyo nombre está bajo el puntero, si lo hay. */
function paisEnEtiqueta(map: MapaML, caja: [maplibregl.PointLike, maplibregl.PointLike]): string | null {
  const capas = ETIQUETAS_PAIS.filter((id) => map.getLayer(id));
  for (const f of map.queryRenderedFeatures(caja, { layers: capas })) {
    const iso = String(f.properties?.iso_a2 ?? "").toLowerCase();
    if (PAISES_CON_FICHA.has(iso)) return iso;
  }
  return null;
}

/** Contornos de los países con ficha, para pulsar en ellos. */
export function showPaisesToque(map: MapaML, contornos: ZonasPais): void {
  (map.getSource("paises-toque") as GeoJSONSource).setData(contornos);
}

/** Pinta las regiones del país abierto (o nada) con sus nombres. */
export function showPais(map: MapaML, pais: Pais | null, zonas: ZonasPais | null): void {
  (map.getSource("pais") as GeoJSONSource).setData(pais && zonas ? zonas : vacio);
  const nombres = new Map(pais?.regiones.map((r) => [r.id, r.nombre]) ?? []);
  (map.getSource("pais-nombres") as GeoJSONSource).setData({
    type: "FeatureCollection",
    features: (pais?.regiones ?? []).flatMap((r) =>
      r.centro && nombres.has(r.id)
        ? [{ type: "Feature" as const, properties: { nombre: r.nombre }, geometry: { type: "Point" as const, coordinates: r.centro } }]
        : [],
    ),
  });
}

/** Encuadra un rectángulo [oeste, sur, este, norte]. */
export function flyToBox(map: MapaML, caja: [number, number, number, number], padding: maplibregl.PaddingOptions, maxZoom = 9): void {
  (map as MapaConRotacion).pararRotacion?.();
  pausarRotacion(map, true);
  map.fitBounds(
    [
      [caja[0], caja[1]],
      [caja[2], caja[3]],
    ],
    { padding, duration: reducirMovimiento() ? 0 : 1800, essential: false, maxZoom },
  );
}

/** Pinta las zonas de todos los conflictos; las del activo, más marcadas. */
export function showZones(map: MapaML, todas: { conflicto: Conflicto; zonas: Zonas }[], activo: string | null): void {
  (map.getSource("zonas") as GeoJSONSource).setData({
    type: "FeatureCollection",
    features: todas.flatMap(({ conflicto: c, zonas }) => {
      const colores = new Map(c.facciones.map((f) => [f.id, f.color]));
      const ocultas = new Set(c.id === activo ? [] : c.facciones.filter((f) => f.solo_al_abrir).map((f) => f.id));
      return zonas.features.filter((f) => !ocultas.has(f.properties.faccion)).map((f) => ({
        ...f,
        properties: { ...f.properties, color: colores.get(f.properties.faccion) ?? "#888888", conflicto: c.id, activo: c.id === activo },
      }));
    }),
  });
}

/** Flechas de las direcciones de ataque (o ninguna). */
export function showAtaques(map: MapaML, ataques: Frente["ataques"]): void {
  (map.getSource("ataques") as GeoJSONSource).setData({
    type: "FeatureCollection",
    features: ataques.map((a) => ({ type: "Feature", properties: { rumbo: a.rumbo }, geometry: { type: "Point", coordinates: [a.lon, a.lat] } })),
  });
}

const CAPAS_EVENTOS = ["eventos-calor", "eventos-onda-0", "eventos-onda-1", "eventos-marcas", "ataques"];

/** Enseña el frente de una fecha pasada en lugar del actual y de los sucesos de hoy; con null, vuelve al presente. */
export function showHistoria(map: MapaML, paso: PasoFrente | null, hoy: PasoFrente | null, color = "#888888"): void {
  const poner = (id: string, p: PasoFrente | null) =>
    (map.getSource(id) as GeoJSONSource).setData(p ? { type: "Feature", properties: { color }, geometry: p.geometria } : vacio);
  poner("historia", paso);
  poner("historia-hoy", paso && hoy);
  for (const id of CAPAS_EVENTOS) map.setLayoutProperty(id, "visibility", paso ? "none" : "visible");
}

const CAPAS_ZONAS = ["zonas-relleno", "zonas-disputadas", "zonas-brillo", "zonas-borde"];

/** Quita de en medio los sucesos y las zonas de control mientras se mira una capa geopolítica, o los devuelve. */
export function verSucesos(map: MapaML, ver: boolean): void {
  for (const id of [...CAPAS_EVENTOS, ...CAPAS_ZONAS]) map.setLayoutProperty(id, "visibility", ver ? "visible" : "none");
}

const RANGO = new Map(CATEGORIAS.map((c, i) => [c.id, i]));

type MapaConOndas = MapaML & { hayRecientes?: boolean };

/** Pinta los eventos, un marcador por lugar. Los más graves, numerosos y recientes ganan sitio al alejarse. */
export function showEvents(map: MapaML, events: Evento[], now: Date): void {
  const puntos = agruparPorPunto(events);
  let recientes = false;
  (map.getSource("eventos") as GeoJSONSource).setData({
    type: "FeatureCollection",
    features: puntos.map((p) => {
      const edad = Math.max(0, (now.getTime() - Date.parse(p.fecha)) / 3600_000);
      if (edad < 6) recientes = true;
      return {
        type: "Feature",
        properties: {
          ids: p.ids.join("|"),
          pais: p.pais,
          cat: p.cat,
          n: p.n,
          edad_h: edad,
          prio: (RANGO.get(p.cat) ?? 9) * 4 - Math.log2(p.n + 1) + edad / 24,
        },
        geometry: { type: "Point", coordinates: [p.lon, p.lat] },
      };
    }),
  });
  (map as MapaConOndas).hayRecientes = recientes;
}

export function flyToConflict(map: MapaML, c: Conflicto, padding: maplibregl.PaddingOptions): void {
  (map as MapaConRotacion).pararRotacion?.();
  pausarRotacion(map, true);
  const [o, s, e, n] = c.encuadre;
  map.fitBounds(
    [
      [o, s],
      [e, n],
    ],
    { padding, duration: reducirMovimiento() ? 0 : 2200, essential: false, maxZoom: 10 },
  );
}

/** Vuela a un punto; `offset` lo aparta del centro (en píxeles) para que ninguna hoja tape su ficha. */
export function flyToPoint(map: MapaML, lon: number, lat: number, zoom = 8, offset: [number, number] = [0, 0]): void {
  (map as MapaConRotacion).pararRotacion?.();
  map.flyTo({ center: [lon, lat], offset, zoom: Math.max(zoom, map.getZoom()), duration: reducirMovimiento() ? 0 : 2000 });
}

/** Desliza el mapa, sin cambiar el zoom, para que un lugar quede en el hueco que dejan las hojas abiertas. */
export function deslizarA(map: MapaML, lugar: maplibregl.LngLat, offset: [number, number]): void {
  (map as MapaConRotacion).pararRotacion?.();
  map.easeTo({ center: lugar, offset, duration: reducirMovimiento() ? 0 : 700 });
}

export function flyHome(map: MapaML): void {
  map.flyTo({ center: VISTA_INICIAL.center, zoom: VISTA_INICIAL.zoom(), duration: reducirMovimiento() ? 0 : 1800 });
}
