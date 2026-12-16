import "@fontsource-variable/archivo/wdth.css";
import "maplibre-gl/dist/maplibre-gl.css";
import "./style.css";
import * as maplibregl from "maplibre-gl";
import { CATEGORIAS } from "./lib/categorias";
import { alertas, filtrarEventos, ordenarConflictos, paraCinta } from "./lib/filtros";
import type { LugarPalestino } from "./lib/nombres";
import { destino } from "./lib/geo";
import { idDesdeHash } from "./lib/time";
import { createMap, flyHome, flyToConflict, flyToPoint, pausarRotacion, showEvents, showZones } from "./map";
import type { Categoria, Conflicto, Evento, Meta, Noticia, Zonas } from "./types";
import { HORAS, marcarChip, renderChips, renderTiempo } from "./ui/barra";
import { renderHeader } from "./ui/header";
import { activarBuscador, fichaEvento, fichaPunto, renderAlertas, renderCinta, renderFiltros } from "./ui/hojas";
import { svgUI } from "./ui/iconos";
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
  movil() ? { top: 120, bottom: innerHeight * 0.5, left: 20, right: 20 } : { top: 110, bottom: 80, left: 80, right: 460 };

type Hoja = "hoja-buscar" | "hoja-filtros" | "hoja-alertas";
const BOTON: Record<Hoja, string> = { "hoja-buscar": "btn-buscar", "hoja-filtros": "btn-filtros", "hoja-alertas": "btn-alertas" };
const HOJAS = Object.keys(BOTON) as Hoja[];

async function iniciar() {
  const now = new Date();
  const [crudos, meta, eventos, nombres] = await Promise.all([
    cargar<Conflicto[]>("conflicts.json"),
    cargar<Meta>("live/meta.json"),
    cargar<Evento[]>("live/events.json"),
    cargar<{ lugares: LugarPalestino[] }>("nombres-palestinos.json"),
  ]);
  const estado = $("estado");
  if (!crudos) {
    estado.textContent = "No se ha podido cargar la lista de conflictos. Recargue la página.";
    estado.classList.add("estado-aviso");
    return;
  }
  const conflictos = ordenarConflictos(crudos);
  // Los eventos del formato antiguo (sin categoría) se ignoran.
  const todos = (eventos ?? []).filter((e) => typeof e.cat === "string");
  const porId = new Map(todos.map((e) => [e.id, e]));
  renderHeader(estado, conflictos.length, meta, now);

  const filtro = { horas: 72, cats: new Set<Categoria>(CATEGORIAS.map((c) => c.id)) };
  const visibles = () => filtrarEventos(todos, filtro, now);
  let actual: string | null = null;

  const panel = $("panel");
  const chips = $("chips");
  const menu = $("menu-conflictos");
  const popup = new maplibregl.Popup({ closeButton: true, maxWidth: "300px", className: "popup-evento", offset: [0, -34] });

  // Hojas laterales: solo una abierta por lado.
  const cerrarHoja = (id: Hoja) => {
    $(id).hidden = true;
    $(BOTON[id]).setAttribute("aria-expanded", "false");
  };
  const abrirHoja = (id: Hoja) => {
    const izq = $(id).classList.contains("hoja-izq");
    for (const otra of HOJAS) if (otra !== id && (movil() || $(otra).classList.contains("hoja-izq") === izq)) cerrarHoja(otra);
    if (!izq || movil()) cerrarConflicto(false);
    $(id).hidden = false;
    $(BOTON[id]).setAttribute("aria-expanded", "true");
    if (id === "hoja-buscar") $("buscador").focus();
  };
  for (const id of HOJAS) $(BOTON[id]).addEventListener("click", () => ($(id).hidden ? abrirHoja(id) : cerrarHoja(id)));
  for (const b of document.querySelectorAll<HTMLButtonElement>("[data-cierra]")) {
    b.addEventListener("click", () => cerrarHoja(b.dataset.cierra as Hoja));
  }
  $("btn-buscar").prepend(svgUI("buscar"));
  $("btn-filtros").prepend(svgUI("filtros"));
  $("btn-alertas").prepend(svgUI("campana"));

  const mapaListo = createMap($("mapa"), nombres?.lugares ?? [], {
    evento: (ids) => {
      const evs = ids.flatMap((id) => porId.get(id) ?? []);
      if (evs.length === 1) abrirEvento(evs[0], false);
      else if (evs.length > 1) abrirPunto(evs);
    },
    conflicto: (id) => void seleccionar(id),
  });
  const conMapa = (f: (map: maplibregl.Map) => void) => void mapaListo.then(f);

  // Zonas de todos los conflictos, siempre a la vista.
  const zonas = new Map<string, Zonas>();
  const pintarZonas = () =>
    conMapa((map) =>
      showZones(
        map,
        conflictos.flatMap((c) => {
          const z = zonas.get(c.id);
          return z ? [{ conflicto: c, zonas: z }] : [];
        }),
        actual,
      ),
    );
  void Promise.all(
    conflictos.map(async (c) => {
      const z = await cargar<Zonas>(`zones/${c.id}.geojson`);
      if (z) zonas.set(c.id, z);
    }),
  ).then(pintarZonas);

  const abrirEvento = (e: Evento, volar: boolean) => {
    conMapa((map) => {
      if (volar) flyToPoint(map, e.lon, e.lat, 7);
      const c = conflictos.find((x) => x.id === e.conflicto) ?? null;
      popup.setLngLat([e.lon, e.lat]).setDOMContent(fichaEvento(e, now, c, (id) => void seleccionar(id))).addTo(map);
    });
  };

  const abrirPunto = (evs: Evento[]) => {
    conMapa((map) => {
      popup.setLngLat([evs[0].lon, evs[0].lat]).setDOMContent(fichaPunto(evs, now, (e) => abrirEvento(e, false))).addTo(map);
    });
  };

  const cerrarConflicto = (volverAlMundo: boolean) => {
    if (!actual) return;
    actual = null;
    panel.hidden = true;
    marcarChip(chips, menu, null);
    history.replaceState(null, "", location.pathname);
    pintarZonas();
    conMapa((map) => {
      pausarRotacion(map, false);
      if (volverAlMundo) flyHome(map);
    });
  };

  const pintarPanel = async (c: Conflicto) => {
    const noticias = await cargar<Noticia[]>(`live/news/${c.id}.json`);
    if (actual !== c.id) return;
    renderPanel(panel, {
      conflicto: c,
      zonas: zonas.get(c.id) ?? null,
      noticias,
      eventos: visibles()
        .filter((e) => e.conflicto === c.id)
        .reduce((t, e) => t + e.n, 0),
      ventana: HORAS.find((h) => h.horas === filtro.horas)!.etiqueta,
      now,
      onClose: () => cerrarConflicto(true),
    });
  };

  const seleccionar = async (id: string) => {
    const c = conflictos.find((x) => x.id === id);
    if (!c) return;
    actual = id;
    popup.remove();
    for (const h of HOJAS) if (movil() || !$(h).classList.contains("hoja-izq")) cerrarHoja(h);
    marcarChip(chips, menu, id);
    history.replaceState(null, "", `#${id}`);
    pintarZonas();
    conMapa((map) => flyToConflict(map, c, margen()));
    await pintarPanel(c);
  };

  // Todo lo que depende de la ventana de tiempo y de las categorías.
  const actualizar = () => {
    const evs = visibles();
    const recuento = new Map<Categoria, number>();
    for (const e of filtrarEventos(todos, { horas: filtro.horas, cats: null }, now)) recuento.set(e.cat, (recuento.get(e.cat) ?? 0) + e.n);
    renderFiltros($("filtros"), filtro.cats, recuento, (nuevas) => {
      filtro.cats = nuevas;
      actualizar();
    });
    $("insignia-filtros").textContent = filtro.cats.size === CATEGORIAS.length ? "" : String(filtro.cats.size);
    const graves = alertas(evs, now);
    $("insignia-alertas").textContent = graves.length ? (graves.length >= 80 ? "80+" : String(graves.length)) : "";
    renderAlertas($("alertas"), graves, now, (e) => {
      if (movil()) cerrarHoja("hoja-alertas");
      abrirEvento(e, true);
    });
    renderCinta($("cinta"), paraCinta(evs), (e) => abrirEvento(e, true));
    conMapa((map) => showEvents(map, evs, now));
    const c = conflictos.find((x) => x.id === actual);
    if (c) void pintarPanel(c);
  };

  renderChips(chips, menu, conflictos, movil() ? 4 : 6, (id) => void seleccionar(id));
  renderTiempo($("tiempo"), filtro.horas, (h) => {
    filtro.horas = h;
    actualizar();
  });
  activarBuscador(
    $<HTMLInputElement>("buscador"),
    $("resultados"),
    () => ({ conflictos, eventos: visibles() }),
    (id) => void seleccionar(id),
    (lon, lat) => {
      if (movil()) cerrarHoja("hoja-buscar");
      conMapa((map) => flyToPoint(map, lon, lat, 8));
    },
  );
  for (const b of $("modos").querySelectorAll<HTMLButtonElement>("button")) {
    b.addEventListener("click", () => {
      document.body.classList.remove("modo-normal", "modo-nocturna", "modo-termica");
      document.body.classList.add(`modo-${b.dataset.modo}`);
      for (const x of $("modos").querySelectorAll("button")) x.setAttribute("aria-pressed", String(x === b));
    });
  }
  $("marca").addEventListener("click", (e) => {
    e.preventDefault();
    popup.remove();
    if (actual) cerrarConflicto(true);
    else conMapa(flyHome);
  });
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (actual) cerrarConflicto(true);
    for (const h of HOJAS) cerrarHoja(h);
  });

  actualizar();
  const inicial = idDesdeHash(location.hash);
  if (inicial) void seleccionar(inicial);

  const map = await mapaListo;
  if (import.meta.env.DEV) (window as unknown as { __mapa: unknown }).__mapa = map;
  // El resplandor rojo abraza el globo: su diámetro es el del disco del planeta en pantalla,
  // medido proyectando puntos cada vez más lejanos del centro hasta el horizonte.
  const resplandor = () => {
    const z = map.getZoom();
    document.body.classList.toggle("acercado", z >= 3.2);
    if (z >= 3.2) return;
    const c = map.getCenter();
    const centro = map.project(c);
    let radio = 0;
    for (let d = 40; d <= 100; d += 0.5) {
      const p = map.project(destino(c.lng, c.lat, 90, d));
      radio = Math.max(radio, Math.hypot(p.x - centro.x, p.y - centro.y));
    }
    document.documentElement.style.setProperty("--globo", `${Math.round(2 * radio)}px`);
  };
  map.on("zoom", resplandor);
  map.on("resize", resplandor);
  resplandor();
}

void iniciar();
