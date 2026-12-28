import type { FeatureCollection, MultiLineString } from "geojson";
import type * as maplibregl from "maplibre-gl";
import type { GeoJSONSource, Map as MapaML } from "maplibre-gl";
import type { Barco } from "./lib/ais";
import { COLOR_AVISO, COLOR_CABLE, COLOR_ESTRECHO, COLOR_INCIDENTE, COLOR_MARITIMA } from "./lib/capas";
import type { Aire, CapaId, Estrecho, Incidente, PropiedadesCable, PropiedadesDisputa } from "./types";
import { COLOR_TIPO } from "./ui/pais";

type Expr = maplibregl.ExpressionSpecification;
const vacio = { type: "FeatureCollection" as const, features: [] };

/** Capas del mapa de cada capa geopolítica. */
const DE: Record<CapaId, string[]> = {
  cables: ["g-cables-brillo", "g-cables", "g-cables-esquema", "g-incidentes", "g-estrechos", "g-estrechos-nombre"],
  fronteras: ["g-disputas", "g-disputas-trama", "g-disputas-borde", "g-disputas-punto", "g-disputas-nombre"],
  sanciones: ["g-paises", "g-paises-borde"],
  recursos: ["g-paises", "g-paises-borde"],
  trafico: ["g-avisos", "g-avisos-trama", "g-avisos-borde", "g-cielos", "g-cielos-n", "g-barcos", "g-aviones"],
};
/** Las que se pueden pulsar, de la que está encima a la que está debajo. */
const PULSABLES = ["g-aviones", "g-barcos", "g-cielos", "g-incidentes", "g-estrechos", "g-estrechos-nombre", "g-cables", "g-cables-esquema", "g-disputas-punto", "g-disputas", "g-paises", "g-avisos"];
const ATRIBUCION: Record<string, string> = {
  "g-aviones": '<a href="https://www.adsb.lol/" target="_blank" rel="noopener">adsb.lol</a> (ODbL)',
  "g-barcos": 'Barcos: <a href="https://www.digitraffic.fi/en/" target="_blank" rel="noopener">Fintraffic / digitraffic.fi</a> (CC BY 4.0)',
};
const FUENTES = ["g-cables", "g-incidentes", "g-estrechos", "g-disputas", "g-cielos", "g-barcos", "g-aviones"];

/** Silueta blanca con borde oscuro, orientada al norte. */
function silueta(trazo: string, relleno: string, lado = 48): ImageData {
  const c = document.createElement("canvas");
  c.width = c.height = lado;
  const ctx = c.getContext("2d")!;
  ctx.scale(lado / 24, lado / 24);
  const p = new Path2D(trazo);
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#0a0a0a";
  ctx.lineWidth = 3;
  ctx.stroke(p);
  ctx.fillStyle = relleno;
  ctx.fill(p);
  return ctx.getImageData(0, 0, lado, lado);
}
const AVION = "M12 2 C13 2 13.4 3 13.4 5 V9 L21.5 13.8 V15.6 L13.4 13.2 V18 L15.8 19.8 V21.4 L12 20.4 L8.2 21.4 V19.8 L10.6 18 V13.2 L2.5 15.6 V13.8 L10.6 9 V5 C10.6 3 11 2 12 2 Z";
const BARCO = "M12 2 C15.5 6 16.5 9 16.5 13 V21 H7.5 V13 C7.5 9 8.5 6 12 2 Z";
const IMAGENES: Record<string, [string, string]> = {
  "g-avion": [AVION, "#ffffff"],
  "g-petrolero": [BARCO, COLOR_ESTRECHO],
  "g-carga": [BARCO, COLOR_CABLE],
  "g-otro": [BARCO, "#b9c2ca"],
};

function ponerImagenes(map: MapaML) {
  for (const [id, [d, color]] of Object.entries(IMAGENES)) if (!map.hasImage(id)) map.addImage(id, silueta(d, color), { pixelRatio: 2 });
}

/** Añade las capas, apagadas, por debajo de las zonas y los sucesos las que rellenan y por encima las demás. */
export function prepararCapasGeo(map: MapaML): void {
  ponerImagenes(map);
  // Al recuperar el contexto gráfico se pierden las imágenes, no las capas.
  map.on("styleimagemissing", () => ponerImagenes(map));
  for (const id of FUENTES) map.addSource(id, { type: "geojson", data: vacio, attribution: ATRIBUCION[id] });
  const none = { visibility: "none" as const };
  const abajo = "zonas-relleno";
  // Los colores de países enteros, bajo los nombres: si no, los tapan.
  const bajoNombres = map.getStyle().layers.find((l) => l.type === "symbol" && l.id.startsWith("place_"))?.id ?? abajo;
  const nada: Expr = ["==", ["get", "iso"], ""];

  map.addLayer({ id: "g-paises", type: "fill", source: "paises-toque", filter: nada, layout: none, paint: { "fill-color": "#888888", "fill-opacity": 0.62 } }, bajoNombres);
  map.addLayer({ id: "g-paises-borde", type: "line", source: "paises-toque", filter: nada, layout: none, paint: { "line-color": "rgba(5,6,8,0.75)", "line-width": 0.8 } }, bajoNombres);
  map.addLayer({ id: "g-avisos", type: "fill", source: "paises-toque", filter: nada, layout: none, paint: { "fill-color": COLOR_AVISO, "fill-opacity": 0.2 } }, bajoNombres);
  map.addLayer({ id: "g-avisos-trama", type: "fill", source: "paises-toque", filter: nada, layout: none, paint: { "fill-pattern": "trama-disputada", "fill-opacity": 0.4 } }, bajoNombres);
  map.addLayer({ id: "g-avisos-borde", type: "line", source: "paises-toque", filter: nada, layout: none, paint: { "line-color": COLOR_AVISO, "line-width": 1.4 } }, bajoNombres);

  const poligono: Expr = ["!", ["has", "punto"]];
  const color = ["match", ["get", "tipo"], "maritima", COLOR_MARITIMA, ...[...COLOR_TIPO].flat(), "#888888"] as unknown as Expr;
  map.addLayer({ id: "g-disputas", type: "fill", source: "g-disputas", filter: poligono, layout: none, paint: { "fill-color": color, "fill-opacity": 0.5 } }, abajo);
  map.addLayer({ id: "g-disputas-trama", type: "fill", source: "g-disputas", filter: ["all", poligono, ["==", ["get", "tipo"], "disputada"]], layout: none, paint: { "fill-pattern": "trama-disputada", "fill-opacity": 0.6 } }, abajo);
  map.addLayer({ id: "g-disputas-borde", type: "line", source: "g-disputas", filter: poligono, layout: none, paint: { "line-color": color, "line-width": 2 } }, abajo);
  // Muchas son islas o enclaves que no se ven de lejos: un punto las señala hasta que se distingue su contorno.
  map.addLayer({
    id: "g-disputas-punto",
    type: "circle",
    source: "g-disputas",
    filter: ["has", "punto"],
    layout: none,
    paint: {
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 1, 3.6, 6, 7],
      "circle-color": color,
      "circle-stroke-color": "#0a0a0a",
      "circle-stroke-width": 1.4,
    },
  });
  const texto = { "text-font": ["Noto Sans Bold"], "text-max-width": 9, "text-anchor": "top" as const, "text-offset": [0, 0.8] as [number, number] };
  const halo = { "text-color": "#ffffff", "text-halo-color": "rgba(0,0,0,0.9)", "text-halo-width": 1.6 };
  map.addLayer({ id: "g-disputas-nombre", type: "symbol", source: "g-disputas", minzoom: 3, filter: ["has", "punto"], layout: { ...none, ...texto, "text-field": ["get", "nombre"], "text-size": 11.5 }, paint: halo });

  const real: Expr = ["==", ["get", "trazado"], "real"];
  const ancho: Expr = ["interpolate", ["linear"], ["zoom"], 1, 1.1, 5, 1.9, 9, 3];
  const redondo = { ...none, "line-cap": "round" as const, "line-join": "round" as const };
  map.addLayer({ id: "g-cables-brillo", type: "line", source: "g-cables", layout: redondo, paint: { "line-color": COLOR_CABLE, "line-width": 6, "line-blur": 5, "line-opacity": 0.28 } });
  map.addLayer({ id: "g-cables", type: "line", source: "g-cables", filter: real, layout: redondo, paint: { "line-color": COLOR_CABLE, "line-width": ancho, "line-opacity": 0.95 } });
  map.addLayer({ id: "g-cables-esquema", type: "line", source: "g-cables", filter: ["!", real], layout: { ...none, "line-join": "round" }, paint: { "line-color": COLOR_CABLE, "line-width": ancho, "line-opacity": 0.95, "line-dasharray": [2.5, 1.6] } });
  map.addLayer({ id: "g-incidentes", type: "circle", source: "g-incidentes", layout: none, paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 1, 4, 6, 8], "circle-color": COLOR_INCIDENTE, "circle-stroke-color": "#ffffff", "circle-stroke-width": 1.8 } });
  map.addLayer({ id: "g-estrechos", type: "circle", source: "g-estrechos", layout: none, paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 1, 6, 6, 11], "circle-color": "rgba(10,10,10,0.55)", "circle-stroke-color": COLOR_ESTRECHO, "circle-stroke-width": 2.6 } });
  map.addLayer({ id: "g-estrechos-nombre", type: "symbol", source: "g-estrechos", layout: { ...none, ...texto, "text-offset": [0, 1], "text-field": ["get", "nombre"], "text-size": 12.5 }, paint: { ...halo, "text-color": "#ffe0a3" } });

  map.addLayer({ id: "g-cielos", type: "circle", source: "g-cielos", layout: none, paint: { "circle-radius": 14, "circle-color": "rgba(10,12,16,0.82)", "circle-stroke-color": "#ffffff", "circle-stroke-width": 1.4 } });
  map.addLayer({ id: "g-cielos-n", type: "symbol", source: "g-cielos", layout: { ...none, "text-field": ["to-string", ["get", "n"]], "text-font": ["Noto Sans Bold"], "text-size": 12, "text-allow-overlap": true }, paint: { "text-color": "#ffffff" } });
  const girado = { ...none, "icon-rotate": ["get", "rumbo"] as Expr, "icon-rotation-alignment": "map" as const, "icon-allow-overlap": true, "icon-ignore-placement": true };
  map.addLayer({ id: "g-barcos", type: "symbol", source: "g-barcos", minzoom: 3, layout: { ...girado, "icon-image": ["concat", "g-", ["get", "tipo"]], "icon-size": ["interpolate", ["linear"], ["zoom"], 3, 0.3, 7, 0.62, 11, 1] } });
  map.addLayer({ id: "g-aviones", type: "symbol", source: "g-aviones", layout: { ...girado, "icon-image": "g-avion", "icon-size": ["interpolate", ["linear"], ["zoom"], 1, 0.55, 6, 0.95] } });
}

export function verCapas(map: MapaML, activas: ReadonlySet<CapaId>): void {
  const ver = new Set([...activas].flatMap((id) => DE[id]));
  for (const id of new Set(Object.values(DE).flat())) map.setLayoutProperty(id, "visibility", ver.has(id) ? "visible" : "none");
}

const poner = (map: MapaML, id: string, datos: GeoJSON.FeatureCollection) => (map.getSource(id) as GeoJSONSource).setData(datos);
/** Puntos con su lugar en la lista como única propiedad extra: al pulsar uno se busca el original, sin pasar por el mapa. */
const puntos = (xs: { centro: [number, number]; [k: string]: unknown }[], campos: string[] = []) => ({
  type: "FeatureCollection" as const,
  features: xs.map((x, i) => ({
    type: "Feature" as const,
    properties: { i, ...Object.fromEntries(campos.map((c) => [c, x[c]])) },
    geometry: { type: "Point" as const, coordinates: x.centro },
  })),
});

export type Cables = FeatureCollection<MultiLineString, PropiedadesCable>;
export type Disputas = FeatureCollection<GeoJSON.Geometry, PropiedadesDisputa>;

export function ponerCables(map: MapaML, cables: Cables, incidentes: Incidente[], estrechos: Estrecho[]): void {
  poner(map, "g-cables", cables);
  poner(map, "g-incidentes", puntos(incidentes as never[]));
  poner(map, "g-estrechos", puntos(estrechos as never[], ["nombre"]));
}
export const ponerDisputas = (map: MapaML, d: Disputas) => poner(map, "g-disputas", d);
export function ponerAire(map: MapaML, a: Aire): void {
  const conCentro = <T extends { lon: number; lat: number }>(xs: T[]) => xs.map((x) => ({ ...x, centro: [x.lon, x.lat] as [number, number] }));
  poner(map, "g-aviones", puntos(conCentro(a.militares), ["rumbo"]));
  poner(map, "g-cielos", puntos(conCentro(a.cielos), ["n"]));
  const filtro: Expr = ["in", ["get", "iso"], ["literal", a.avisos.flatMap((x) => x.paises)]];
  for (const id of ["g-avisos", "g-avisos-trama", "g-avisos-borde"]) map.setFilter(id, filtro);
}
export function ponerBarcos(map: MapaML, bs: Barco[]): void {
  poner(map, "g-barcos", puntos(bs.map((b) => ({ ...b, centro: [b.lon, b.lat] as [number, number] })), ["rumbo", "tipo"]));
}
/** Colorea países enteros; los que no están en `colores` se quedan como están. */
export function colorearPaises(map: MapaML, colores: Map<string, string>): void {
  map.setFilter("g-paises", ["in", ["get", "iso"], ["literal", [...colores.keys()]]]);
  map.setFilter("g-paises-borde", ["in", ["get", "iso"], ["literal", [...colores.keys()]]]);
  if (colores.size) map.setPaintProperty("g-paises", "fill-color", ["match", ["get", "iso"], ...[...colores].flat(), "#888888"] as unknown as Expr);
}

/** Lo que hay bajo el puntero en las capas encendidas: la capa del mapa y las propiedades, o null. */
export function enCapas(map: MapaML, punto: { x: number; y: number }): { capa: string; props: Record<string, unknown> } | null {
  const caja: [maplibregl.PointLike, maplibregl.PointLike] = [
    [punto.x - 6, punto.y - 6],
    [punto.x + 6, punto.y + 6],
  ];
  // Los rellenos, justo bajo el puntero; líneas y puntos, con margen para el dedo.
  for (const capa of PULSABLES) {
    if (!map.getLayer(capa) || map.getLayoutProperty(capa, "visibility") === "none") continue;
    const relleno = capa === "g-disputas" || capa === "g-paises" || capa === "g-avisos";
    const f = map.queryRenderedFeatures(relleno ? [punto.x, punto.y] : caja, { layers: [capa] })[0];
    if (f) return { capa, props: f.properties };
  }
  return null;
}
