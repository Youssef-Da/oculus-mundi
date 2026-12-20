import "@fontsource-variable/archivo/wdth.css";
import "maplibre-gl/dist/maplibre-gl.css";
import "./style.css";
import * as maplibregl from "maplibre-gl";
import { CATEGORIAS } from "./lib/categorias";
import { alertas, filtrarEventos, ordenarConflictos, paraCinta } from "./lib/filtros";
import type { LugarPalestino } from "./lib/nombres";
import { destino } from "./lib/geo";
import { idDesdeHash } from "./lib/time";
import { createMap, flyHome, flyToBox, flyToConflict, flyToPoint, PAISES_CON_FICHA, pausarRotacion, showEvents, showPais, showPaisesToque, showZones } from "./map";
import type { Categoria, Conflicto, Detalle, Evento, Meta, Noticia, Pais, Zonas, ZonasPais } from "./types";
import { HORAS, marcarChip, renderChips, renderTiempo } from "./ui/barra";
import { renderHeader } from "./ui/header";
import { activarBuscador, fichaEvento, fichaPunto, renderAlertas, renderCinta, renderFiltros } from "./ui/hojas";
import { svgUI } from "./ui/iconos";
import { renderPais } from "./ui/pais";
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
  // Las fichas de país pesan más que todo lo demás junto: se descargan aparte, sin retrasar el arranque.
  const paises: Pais[] = [];
  const paisesListos = cargar<Pais[]>("paises.json").then((ps) => {
    for (const p of ps ?? []) {
      paises.push(p);
      PAISES_CON_FICHA.add(p.iso);
    }
  });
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
  /** País abierto en el panel (excluye un conflicto abierto). */
  let paisAbierto: { pais: Pais; vista: "regiones" | "gobierno" } | null = null;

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
    if (!izq || movil()) {
      cerrarConflicto(false);
      cerrarPais();
    }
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
    pais: (iso) => void abrirPais(iso, "regiones"),
  });
  const conMapa = (f: (map: maplibregl.Map) => void) => void mapaListo.then(f);
  void cargar<ZonasPais>("paises-contorno.geojson").then((c) => c && conMapa((map) => showPaisesToque(map, c)));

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
  ).then(() => {
    pintarZonas();
    // Si el panel se abrió antes de que llegaran las zonas, se repinta con su leyenda.
    const c = conflictos.find((x) => x.id === actual);
    if (c) void pintarPanel(c);
  });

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

  const detalles = new Map<string, Promise<Detalle[] | null>>();
  const pintarPanel = async (c: Conflicto) => {
    if (!detalles.has(c.id)) detalles.set(c.id, cargar<Detalle[]>(`detalle/${c.id}.json`));
    const [noticias, detalle] = await Promise.all([cargar<Noticia[]>(`live/news/${c.id}.json`), detalles.get(c.id)!]);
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
      detalle,
      onZona: (z) => conMapa((map) => flyToBox(map, z.encuadre, margen(), 9)),
      onClose: () => cerrarConflicto(false),
    });
  };

  const zonasPais = new Map<string, Promise<ZonasPais | null>>();
  const cerrarPais = () => {
    if (!paisAbierto) return;
    paisAbierto = null;
    panel.hidden = true;
    history.replaceState(null, "", location.pathname);
    conMapa((map) => {
      showPais(map, null, null);
      pausarRotacion(map, false);
    });
  };
  // null: pedidas y aún sin llegar.
  const noticiasPais = new Map<string, Noticia[] | null>();
  const noticiasCargadas = (iso: string) => {
    const n = noticiasPais.get(iso);
    return n === null ? undefined : n;
  };
  const pintarPais = () => {
    if (!paisAbierto) return;
    const { pais, vista } = paisAbierto;
    if (!noticiasPais.has(pais.iso)) {
      noticiasPais.set(pais.iso, null);
      void cargar<Noticia[]>(`live/news/paises/${pais.iso}.json`).then((n) => {
        noticiasPais.set(pais.iso, n ?? []);
        if (paisAbierto?.pais.iso === pais.iso && paisAbierto.vista === "regiones") pintarPais();
      });
    }
    history.replaceState(null, "", `#pais-${pais.iso}${vista === "gobierno" ? "/gobierno" : ""}`);
    renderPais(panel, {
      pais,
      vista,
      now,
      noticias: noticiasCargadas(pais.iso),
      onVista: (v) => {
        if (paisAbierto) paisAbierto.vista = v;
        pintarPais();
      },
      onRegion: (r) => r.encuadre && conMapa((map) => flyToBox(map, r.encuadre!, margen(), 8)),
      onClose: cerrarPais,
    });
  };
  const abrirPais = async (iso: string, vista: "regiones" | "gobierno") => {
    await paisesListos;
    const pais = paises.find((p) => p.iso === iso);
    if (!pais) return;
    popup.remove();
    cerrarConflicto(false);
    for (const h of HOJAS) if (movil() || !$(h).classList.contains("hoja-izq")) cerrarHoja(h);
    const mismo = paisAbierto?.pais.iso === iso;
    paisAbierto = { pais, vista };
    pintarPais();
    if (!mismo) conMapa((map) => flyToBox(map, pais.encuadre, margen(), 7));
    if (!zonasPais.has(iso)) zonasPais.set(iso, cargar<ZonasPais>(`paises/${iso}.geojson`));
    const z = await zonasPais.get(iso)!;
    if (paisAbierto?.pais.iso === iso) conMapa((map) => showPais(map, pais, z));
  };

  const seleccionar = async (id: string) => {
    const c = conflictos.find((x) => x.id === id);
    if (!c) return;
    cerrarPais();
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
    () => ({ conflictos, eventos: visibles(), paises }),
    (id) => void seleccionar(id),
    (lon, lat) => {
      if (movil()) cerrarHoja("hoja-buscar");
      conMapa((map) => flyToPoint(map, lon, lat, 8));
    },
    (iso) => void abrirPais(iso, "regiones"),
  );
  $("marca").addEventListener("click", (e) => {
    e.preventDefault();
    popup.remove();
    cerrarPais();
    if (actual) cerrarConflicto(true);
    else conMapa(flyHome);
  });
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (actual) cerrarConflicto(false);
    cerrarPais();
    for (const h of HOJAS) cerrarHoja(h);
  });

  actualizar();
  // Enlaces: #<conflicto>, #pais-<iso> o #pais-<iso>/gobierno.
  const seguirEnlace = () => {
    const id = idDesdeHash(location.hash);
    const enlacePais = id?.match(/^pais-([a-z]{2})(\/gobierno)?$/);
    if (enlacePais) void abrirPais(enlacePais[1], enlacePais[2] ? "gobierno" : "regiones");
    else if (id && id !== actual) void seleccionar(id);
  };
  addEventListener("hashchange", seguirEnlace);
  seguirEnlace();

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
