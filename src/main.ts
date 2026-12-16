import "@fontsource-variable/archivo/wdth.css";
import "maplibre-gl/dist/maplibre-gl.css";
import "./style.css";
import * as maplibregl from "maplibre-gl";
import { formatDate, idDesdeHash, timeAgo } from "./lib/time";
import { createMap, flyHome, flyToConflict, markActiveConflict, pausarRotacion, showConflictMarkers, showEvents, showZones } from "./map";
import type { Conflicto, Evento, Meta, Noticia, Zonas } from "./types";
import { el, enlace } from "./ui/dom";
import { renderHeader } from "./ui/header";
import { marcarActivo, ordenarConflictos, renderList } from "./ui/list";
import { renderPanel } from "./ui/panel";

const BASE = import.meta.env.BASE_URL;

async function cargar<T>(ruta: string): Promise<T | null> {
  try {
    const r = await fetch(`${BASE}data/${ruta}`, { cache: "no-cache" });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const movil = () => matchMedia("(max-width: 767px)").matches;
const margen = (): maplibregl.PaddingOptions =>
  movil() ? { top: 70, bottom: innerHeight * 0.5, left: 20, right: 20 } : { top: 90, bottom: 60, left: 320, right: 440 };

async function iniciar() {
  const now = new Date();
  const [conflictosCrudos, meta, eventos] = await Promise.all([
    cargar<Conflicto[]>("conflicts.json"),
    cargar<Meta>("live/meta.json"),
    cargar<Evento[]>("live/events.json"),
  ]);
  const estado = $("estado");
  if (!conflictosCrudos) {
    estado.textContent = "No se ha podido cargar la lista de conflictos. Recargue la página.";
    estado.classList.add("estado-aviso");
    return;
  }
  const conflictos = ordenarConflictos(conflictosCrudos);
  const evs = eventos ?? [];
  renderHeader(estado, conflictos.length, meta, now);

  const ol = $<HTMLOListElement>("conflictos");
  const panel = $("panel");
  const lista = $("lista");
  const asa = $<HTMLButtonElement>("lista-asa");
  let actual: string | null = null;

  // La lista y el panel funcionan aunque el mapa tarde o no llegue a cargar.
  const mapaListo = createMap($("mapa"));
  const conMapa = (f: (map: maplibregl.Map) => void) => void mapaListo.then(f);

  const cerrar = () => {
    actual = null;
    panel.hidden = true;
    marcarActivo(ol, null);
    history.replaceState(null, "", location.pathname);
    conMapa((map) => {
      showZones(map, null, null);
      markActiveConflict(map, conflictos, null);
      pausarRotacion(map, false);
    });
  };

  const seleccionar = async (id: string) => {
    const c = conflictos.find((x) => x.id === id);
    if (!c) return;
    actual = id;
    marcarActivo(ol, id);
    lista.classList.remove("abierta");
    asa.setAttribute("aria-expanded", "false");
    history.replaceState(null, "", `#${id}`);
    conMapa((map) => {
      markActiveConflict(map, conflictos, id);
      flyToConflict(map, c, margen());
    });
    const [zonas, noticias] = await Promise.all([
      cargar<Zonas>(`zones/${id}.geojson`),
      cargar<Noticia[]>(`live/news/${id}.json`),
    ]);
    if (actual !== id) return;
    conMapa((map) => {
      if (actual === id) showZones(map, c, zonas);
    });
    renderPanel(panel, {
      conflicto: c,
      zonas,
      noticias,
      eventos48h: evs.filter((e) => e.conflicto === id).length,
      now,
      onClose: cerrar,
    });
  };

  renderList(ol, conflictos, evs, seleccionar);
  $("vista-global").addEventListener("click", () => {
    cerrar();
    conMapa(flyHome);
  });
  asa.addEventListener("click", () => {
    const abierta = lista.classList.toggle("abierta");
    asa.setAttribute("aria-expanded", String(abierta));
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && actual) cerrar();
  });

  const inicial = idDesdeHash(location.hash);
  if (inicial) void seleccionar(inicial);

  const map = await mapaListo;
  if (import.meta.env.DEV) (window as unknown as { __mapa: unknown }).__mapa = map;
  // El iris abraza el globo: su diámetro sigue al del planeta (≈ 512·2^zoom/π px).
  const iris = () => {
    const z = map.getZoom();
    document.body.classList.toggle("acercado", z >= 2.6);
    document.documentElement.style.setProperty("--iris", `${Math.round((1.22 * 512 * 2 ** z) / Math.PI)}px`);
  };
  map.on("zoom", iris);
  iris();

  showConflictMarkers(map, conflictos, seleccionar);
  const popup = new maplibregl.Popup({ closeButton: true, maxWidth: "280px", className: "popup-evento" });
  showEvents(map, evs, now, (e) => {
    const c = el("div");
    c.append(
      el("strong", "", e.lugar || "Lugar sin nombre"),
      el("p", "", e.actores || "Actores no identificados"),
      el("p", "popup-meta", `${formatDate(e.fecha)}, ${timeAgo(e.fecha, now)}`),
      enlace(e.url, "Noticia de origen"),
    );
    popup.setLngLat([e.lon, e.lat]).setDOMContent(c).addTo(map);
  });
}

void iniciar();
