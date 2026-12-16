import * as maplibregl from "maplibre-gl";
import type { GeoJSONSource, Map as MapaML } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import type { Conflicto, Evento, Zonas } from "./types";

// MapLibre 6 carga su worker desde un fichero aparte: Vite lo publica y aquí se indica su URL.
maplibregl.setWorkerUrl(workerUrl);

const ESTILO = "https://tiles.openfreemap.org/styles/dark";
const TINTA = {
  tierra: "#122130",
  mar: "#08111a",
  frontera: "#3d5568",
  region: "#24384a",
  texto: "#7f93a3",
};
const AMBAR = "#f0a23b";
const reducirMovimiento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Tiñe el estilo gris de OpenFreeMap con la paleta de tinta y pone los nombres en español. */
function teñir(map: MapaML) {
  const pintar = (id: string, prop: string, valor: unknown) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (map.getLayer(id)) map.setPaintProperty(id, prop as any, valor);
  };
  pintar("background", "background-color", TINTA.tierra);
  pintar("water", "fill-color", TINTA.mar);
  pintar("waterway", "line-color", TINTA.mar);
  for (const id of ["boundary_country_z0-4", "boundary_country_z5-"]) pintar(id, "line-color", TINTA.frontera);
  pintar("boundary_state", "line-color", TINTA.region);
  for (const capa of map.getStyle().layers) {
    if (capa.type !== "symbol" || !capa.id.startsWith("place_")) continue;
    map.setLayoutProperty(capa.id, "text-field", ["coalesce", ["get", "name:es"], ["get", "name:latin"], ["get", "name"]]);
    pintar(capa.id, "text-color", TINTA.texto);
    pintar(capa.id, "text-halo-color", "rgba(8,17,26,0.85)");
  }
}

type MapaConRotacion = MapaML & { pararRotacion?: () => void; rotacionPausada?: boolean };

/** Detiene la rotación mientras hay un conflicto abierto; se reanuda al cerrarlo. */
export function pausarRotacion(map: MapaML, pausada: boolean): void {
  (map as MapaConRotacion).rotacionPausada = pausada;
}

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
  const paso = () => {
    if (quieto && !(map as MapaConRotacion).rotacionPausada && map.getZoom() < 3 && !map.isMoving()) {
      const c = map.getCenter();
      map.jumpTo({ center: [c.lng + 0.04, c.lat] });
    }
    requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
  // Que la rotación se pare también al volar a un conflicto desde la lista.
  (map as MapaConRotacion).pararRotacion = parar;
}

/** Trama rayada para las zonas disputadas. */
function trama(): ImageData {
  const lado = 12;
  const c = document.createElement("canvas");
  c.width = c.height = lado;
  const ctx = c.getContext("2d")!;
  ctx.strokeStyle = "rgba(233,227,214,0.55)";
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

export function createMap(container: HTMLElement): Promise<MapaML> {
  const map = new maplibregl.Map({
    container,
    style: ESTILO,
    center: [30, 22],
    zoom: innerWidth < 768 ? 1.1 : 1.8,
    minZoom: 1,
    maxPitch: 0,
    attributionControl: { compact: true, customAttribution: "Eventos y noticias: GDELT Project" },
  });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
  return new Promise((resolve) => {
    map.on("style.load", () => {
      map.setProjection({ type: "globe" });
      map.setSky({
        "sky-color": "#0b1520",
        "horizon-color": "#1f3a4f",
        "fog-color": "#0b1520",
        "sky-horizon-blend": 0.6,
        "horizon-fog-blend": 0.5,
        "fog-ground-blend": 0.8,
        "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 1, 5, 1, 7, 0],
      });
      teñir(map);
      map.addImage("trama-disputada", trama());
      prepararCapas(map);
      rotar(map);
      resolve(map);
    });
  });
}

function prepararCapas(map: MapaML) {
  const vacio = { type: "FeatureCollection" as const, features: [] };
  map.addSource("zonas", { type: "geojson", data: vacio });
  map.addLayer({ id: "zonas-relleno", type: "fill", source: "zonas", paint: { "fill-color": ["get", "color"], "fill-opacity": 0.32 } });
  map.addLayer({
    id: "zonas-disputadas",
    type: "fill",
    source: "zonas",
    filter: ["==", ["get", "estado"], "disputada"],
    paint: { "fill-pattern": "trama-disputada" },
  });
  map.addLayer({
    id: "zonas-borde",
    type: "line",
    source: "zonas",
    paint: { "line-color": ["get", "color"], "line-width": 1.2, "line-opacity": 0.9 },
  });

  map.addSource("eventos", { type: "geojson", data: vacio });
  map.addLayer({
    id: "eventos-halo",
    type: "circle",
    source: "eventos",
    paint: { "circle-color": AMBAR, "circle-opacity": 0, "circle-radius": 4, "circle-blur": 0.6 },
  });
  map.addLayer({
    id: "eventos",
    type: "circle",
    source: "eventos",
    paint: {
      "circle-color": AMBAR,
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 2, 2.2, 8, 4.5],
      "circle-stroke-color": "#08111a",
      "circle-stroke-width": 0.8,
      "circle-opacity": ["interpolate", ["linear"], ["get", "edad_h"], 0, 1, 48, 0.35],
    },
  });

  map.addSource("conflictos", { type: "geojson", data: vacio });
  map.addLayer({
    id: "conflictos-iris",
    type: "circle",
    source: "conflictos",
    maxzoom: 5,
    paint: {
      "circle-radius": ["match", ["get", "intensidad"], "alta", 16, "media", 12, 9],
      "circle-color": "rgba(0,0,0,0)",
      "circle-stroke-color": "#e9e3d6",
      "circle-stroke-width": 1,
      "circle-stroke-opacity": ["case", ["boolean", ["feature-state", "activo"], false], 1, 0.45],
    },
  });
  map.addLayer({
    id: "conflictos-pupila",
    type: "circle",
    source: "conflictos",
    maxzoom: 5,
    paint: {
      "circle-radius": ["match", ["get", "intensidad"], "alta", 4.5, "media", 3.5, 2.5],
      "circle-color": "#e9e3d6",
    },
  });
  map.addLayer({
    id: "conflictos-nombre",
    type: "symbol",
    source: "conflictos",
    maxzoom: 5,
    layout: {
      "text-field": ["get", "nombre"],
      "text-font": ["Noto Sans Regular"],
      "text-size": 12,
      "text-offset": [0, 1.7],
      "text-anchor": "top",
    },
    paint: { "text-color": "#e9e3d6", "text-halo-color": "#08111a", "text-halo-width": 1.4 },
  });

  if (!reducirMovimiento()) {
    // Un único pulso compartido por todos los eventos: un halo que se expande y se apaga.
    const pulso = (t: number) => {
      const f = (t % 2400) / 2400;
      map.setPaintProperty("eventos-halo", "circle-radius", 3 + f * 12);
      map.setPaintProperty("eventos-halo", "circle-opacity", 0.45 * (1 - f));
      requestAnimationFrame(pulso);
    };
    requestAnimationFrame(pulso);
  }
}

export function showConflictMarkers(map: MapaML, conflicts: Conflicto[], onSelect: (id: string) => void): void {
  (map.getSource("conflictos") as GeoJSONSource).setData({
    type: "FeatureCollection",
    features: conflicts.map((c, i) => ({
      type: "Feature",
      id: i,
      properties: { id: c.id, nombre: c.nombre, intensidad: c.intensidad },
      geometry: { type: "Point", coordinates: c.centro },
    })),
  });
  for (const capa of ["conflictos-iris", "conflictos-pupila", "conflictos-nombre"]) {
    map.on("click", capa, (e) => {
      const id = e.features?.[0]?.properties?.id;
      if (id) onSelect(id);
    });
    map.on("mouseenter", capa, () => (map.getCanvas().style.cursor = "pointer"));
    map.on("mouseleave", capa, () => (map.getCanvas().style.cursor = ""));
  }
}

export function markActiveConflict(map: MapaML, conflicts: Conflicto[], id: string | null): void {
  conflicts.forEach((c, i) => map.setFeatureState({ source: "conflictos", id: i }, { activo: c.id === id }));
}

export function showZones(map: MapaML, conflict: Conflicto | null, fc: Zonas | null): void {
  const colores = new Map(conflict?.facciones.map((f) => [f.id, f.color]) ?? []);
  (map.getSource("zonas") as GeoJSONSource).setData({
    type: "FeatureCollection",
    features: (fc?.features ?? []).map((f) => ({
      ...f,
      properties: { ...f.properties, color: colores.get(f.properties.faccion) ?? "#888888" },
    })),
  });
}

export function showEvents(map: MapaML, events: Evento[], now: Date, onClick: (e: Evento) => void): void {
  const porId = new Map(events.map((e) => [e.id, e]));
  (map.getSource("eventos") as GeoJSONSource).setData({
    type: "FeatureCollection",
    features: events.map((e) => ({
      type: "Feature",
      properties: { id: e.id, edad_h: Math.max(0, (now.getTime() - Date.parse(e.fecha)) / 3600_000) },
      geometry: { type: "Point", coordinates: [e.lon, e.lat] },
    })),
  });
  map.on("click", "eventos", (ev) => {
    const e = porId.get(String(ev.features?.[0]?.properties?.id));
    if (e) onClick(e);
  });
  map.on("mouseenter", "eventos", () => (map.getCanvas().style.cursor = "pointer"));
  map.on("mouseleave", "eventos", () => (map.getCanvas().style.cursor = ""));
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
    { padding, duration: reducirMovimiento() ? 0 : 2200, essential: false },
  );
}

export function flyHome(map: MapaML): void {
  map.flyTo({ center: [30, 22], zoom: innerWidth < 768 ? 1.1 : 1.8, duration: reducirMovimiento() ? 0 : 1800 });
}
