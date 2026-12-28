import "@fontsource-variable/archivo/wdth.css";
import "maplibre-gl/dist/maplibre-gl.css";
import "./style.css";
import * as maplibregl from "maplibre-gl";
import { crearCapas } from "./capas";
import { type Ficha, leerHashCapas } from "./lib/capas";
import { CATEGORIAS } from "./lib/categorias";
import { cargar, conMemoria } from "./lib/datos";
import { alertas, filtrarEventos, ordenarConflictos, paraCinta } from "./lib/filtros";
import type { LugarPalestino } from "./lib/nombres";
import { destino } from "./lib/geo";
import { idDesdeHash } from "./lib/time";
import { createMap, deslizarA, flyHome, flyToBox, flyToConflict, flyToPoint, PAISES_CON_FICHA, pausarRotacion, showAtaques, showEvents, showHistoria, showPais, showPaisesToque, showZones, verSucesos } from "./map";
import type { Categoria, Cifras, Conflicto, Detalle, Evento, Frente, Meta, Noticia, Pais, PaisIndice, PasoFrente, Zonas, ZonasPais } from "./types";
import { avisar, compartir } from "./ui/aviso";
import { cerrarMenu, HORAS, marcarActividad, marcarChip, renderChips, renderTiempo } from "./ui/barra";
import { renderFicha } from "./ui/capas";
import { type SeccionFrente, seccionFrente } from "./ui/frente";
import { renderHeader } from "./ui/header";
import { activarBuscador, fichaEvento, fichaPunto, renderAlertas, renderCinta, renderFiltros } from "./ui/hojas";
import { svgUI } from "./ui/iconos";
import { renderPais } from "./ui/pais";
import { renderPanel } from "./ui/panel";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const movil = () => matchMedia("(max-width: 767px)").matches;
const margen = (): maplibregl.PaddingOptions =>
  movil() ? { top: 120, bottom: innerHeight * 0.5, left: 20, right: 20 } : { top: 110, bottom: 80, left: 80, right: 460 };

/** Desvío del centro cuando hay una hoja abierta a la derecha: el punto queda en medio de lo que se ve. */
const hueco = (): [number, number] => (!movil() && document.querySelector(".hoja-der:not([hidden])") ? [-190, 60] : [0, 60]);

type Hoja = "hoja-buscar" | "hoja-filtros" | "hoja-capas" | "hoja-alertas";
const BOTON: Record<Hoja, string> = { "hoja-buscar": "btn-buscar", "hoja-filtros": "btn-filtros", "hoja-capas": "btn-capas", "hoja-alertas": "btn-alertas" };
const HOJAS = Object.keys(BOTON) as Hoja[];
/** Cada cuánto se mira si hay datos nuevos con la página abierta. */
const REVISAR_MS = 10 * 60_000;
const TITULO = document.title;
/** Conflictos con frente/<id>.json. */
const CON_FRENTE = new Set(["ucrania"]);
/** Zonas que cambian con el frente; las demás (Crimea, el Donbás de 2014) están fijas desde antes de 2022. */
const FACCIONES_FRENTE = new Set(["rusia", "avance", "recuperado"]);

async function iniciar() {
  let now = new Date();
  // El mapa se pide a la vez que los datos; lo que se pulse en él se atiende cuando ya hay qué enseñar.
  const nombres = cargar<{ lugares: LugarPalestino[] }>("nombres-palestinos.json");
  const alPulsar = { evento: (_: string[]) => {}, conflicto: (_: string) => {}, pais: (_: string) => {}, capa: async (_: maplibregl.Map, __: { x: number; y: number }) => false };
  /** Sin mapa (sin WebGL o sin servidor de mapas), la ficha de un evento se enseña en el recuadro del aviso. */
  let sinMapa = false;
  const mapaListo = createMap(
    $("mapa"),
    nombres.then((n) => n?.lugares ?? []),
    { evento: (ids) => alPulsar.evento(ids), conflicto: (id) => alPulsar.conflicto(id), pais: (iso) => alPulsar.pais(iso), capa: (map, punto) => alPulsar.capa(map, punto) },
    (motivo) => {
      sinMapa = motivo !== null;
      $("aviso-mapa").textContent = motivo ?? "";
      $("aviso-mapa").hidden = motivo === null;
    },
  );
  const paises: PaisIndice[] = [];
  const paisesListos = cargar<PaisIndice[]>("paises-indice.json").then((ps) => {
    for (const p of ps ?? []) {
      paises.push(p);
      PAISES_CON_FICHA.add(p.iso);
    }
  });
  const [crudos, metaInicial, eventos] = await Promise.all([
    cargar<Conflicto[]>("conflictos.json"),
    cargar<Meta>("live/meta.json"),
    cargar<Evento[]>("live/events.json"),
  ]);
  let meta = metaInicial;
  const estado = $("estado");
  if (!crudos) {
    estado.textContent = "No se ha podido cargar la lista de conflictos. Recargue la página.";
    estado.classList.add("estado-aviso");
    return;
  }
  const conflictos = ordenarConflictos(crudos);
  // Los eventos del formato antiguo (sin categoría) se ignoran.
  let todos: Evento[] = [];
  let porId = new Map<string, Evento>();
  /** No se han podido descargar: no es lo mismo que no haber ninguno. */
  let sinEventos = false;
  const ponerEventos = (evs: Evento[] | null) => {
    sinEventos = evs === null;
    todos = (evs ?? []).filter((e) => typeof e.cat === "string");
    porId = new Map(todos.map((e) => [e.id, e]));
  };
  ponerEventos(eventos);
  const cabecera = () => renderHeader(estado, conflictos.length, meta, new Date(), navigator.onLine);
  cabecera();

  const filtro = { horas: 72, cats: new Set<Categoria>(CATEGORIAS.map((c) => c.id)) };
  const visibles = () => filtrarEventos(todos, filtro, now);
  let actual: string | null = null;
  /** País abierto en el panel (excluye un conflicto abierto). */
  let paisAbierto: { pais: Pais; vista: "regiones" | "gobierno" } | null = null;
  /** Sube con cada panel que se pide: una ficha que llega tarde no tapa la que se abrió después. */
  let pedido = 0;

  const panel = $("panel");
  const chips = $("chips");
  const menu = $("menu-conflictos");
  const popup = new maplibregl.Popup({ closeButton: true, maxWidth: "300px", className: "popup-evento", offset: [0, -34] });
  popup.on("open", () => conMapa((map) => pausarRotacion(map, true, "ficha")));
  popup.on("close", () => conMapa((map) => pausarRotacion(map, false, "ficha")));

  // Foco del teclado: al abrir el panel entra en él y al cerrarlo vuelve a donde estaba.
  let volverA: HTMLElement | null = null;
  const entrarEnPanel = () => {
    const f = document.activeElement as HTMLElement | null;
    if (f && !panel.contains(f)) volverA = f === document.body ? null : f;
    panel.focus({ preventScroll: true });
  };
  const ocultarPanel = () => {
    const dentro = panel.contains(document.activeElement);
    panel.hidden = true;
    document.title = TITULO;
    if (!dentro) return;
    const visible = volverA?.isConnected && volverA.getClientRects().length > 0;
    (visible ? volverA! : chips.querySelector<HTMLElement>(".chip-mas"))?.focus({ preventScroll: true });
  };
  let clavePanel = "";
  /** Repinta el panel sin perder el foco ni, si sigue siendo el mismo, el sitio por el que se iba leyendo. */
  const repintar = (clave: string, pintar: () => void) => {
    const activo = document.activeElement as HTMLElement | null;
    const dentro = !panel.hidden && panel.contains(activo);
    const foco = dentro ? activo?.dataset.foco : undefined;
    const altura = clave === clavePanel && !panel.hidden ? panel.scrollTop : 0;
    clavePanel = clave;
    pintar();
    panel.scrollTop = altura;
    if (dentro) (panel.querySelector<HTMLElement>(`[data-foco="${foco}"]`) ?? panel).focus({ preventScroll: true });
  };
  const copiarEnlace = async () => {
    const res = await compartir(document.title, location.href, movil());
    if (res === "copiado") avisar($("aviso"), "Enlace copiado.");
    else if (res === "fallo") avisar($("aviso"), `No se ha podido copiar. El enlace es ${location.href}`, 12_000);
  };

  // Hojas laterales: solo una abierta por lado.
  const cerrarHoja = (id: Hoja) => {
    const dentro = $(id).contains(document.activeElement);
    $(id).hidden = true;
    $(BOTON[id]).setAttribute("aria-expanded", "false");
    if (dentro) $(BOTON[id]).focus();
  };
  const abrirHoja = (id: Hoja) => {
    const izq = $(id).classList.contains("hoja-izq");
    for (const otra of HOJAS) if (otra !== id && (movil() || $(otra).classList.contains("hoja-izq") === izq)) cerrarHoja(otra);
    if (!izq || movil()) {
      cerrarConflicto(false);
      cerrarPais();
      cerrarFicha();
    }
    $(id).hidden = false;
    $(BOTON[id]).setAttribute("aria-expanded", "true");
    if (id === "hoja-buscar") {
      $("buscador").focus();
      $<HTMLInputElement>("buscador").select();
    }
  };
  for (const id of HOJAS) $(BOTON[id]).addEventListener("click", () => ($(id).hidden ? abrirHoja(id) : cerrarHoja(id)));
  for (const b of document.querySelectorAll<HTMLButtonElement>("[data-cierra]")) {
    b.addEventListener("click", () => cerrarHoja(b.dataset.cierra as Hoja));
  }
  $("btn-buscar").prepend(svgUI("buscar"));
  $("btn-filtros").prepend(svgUI("filtros"));
  $("btn-capas").prepend(svgUI("capas"));
  $("btn-alertas").prepend(svgUI("campana"));

  alPulsar.evento = (ids) => {
    const evs = ids.flatMap((id) => porId.get(id) ?? []);
    if (evs.length === 1) abrirEvento(evs[0], false);
    else if (evs.length > 1) abrirPunto(evs);
  };
  alPulsar.conflicto = (id) => void seleccionar(id);
  alPulsar.pais = (iso) => void abrirPais(iso, "regiones");
  const conMapa = (f: (map: maplibregl.Map) => void) => void mapaListo.then(f);

  // Capas geopolíticas. Con alguna encendida, los sucesos y las zonas se apartan, salvo al abrir un conflicto.
  let fichaAbierta = false;
  let contornosPedidos: Promise<boolean> | null = null;
  const contornos = () =>
    (contornosPedidos ??= cargar<ZonasPais>("paises-toque.geojson").then((c) => {
      if (c) conMapa((map) => showPaisesToque(map, c));
      else contornosPedidos = null;
      return c !== null;
    }));
  const apartarSucesos = () => conMapa((map) => !enHistoria && verSucesos(map, actual !== null || !capas.tapan()));
  const capas = crearCapas({
    hoja: $("capas"),
    insignia: $("insignia-capas"),
    conMapa,
    contornos,
    nombrePais: (iso) => paises.find((p) => p.iso === iso)?.nombre ?? iso.toUpperCase(),
    abrir: (f, lugar) => abrirFicha(f, lugar),
    alCambiar: () => {
      apartarSucesos();
      if (!actual && !paisAbierto) history.replaceState(null, "", sinPanel());
    },
  });
  /** Dirección de la página sin nada abierto en el panel: la de las capas encendidas, si las hay. */
  const sinPanel = () => location.pathname + capas.hash();
  alPulsar.capa = (map, punto) => capas.pulsar(map, punto);
  const cerrarFicha = () => {
    if (!fichaAbierta) return;
    fichaAbierta = false;
    ocultarPanel();
    conMapa((map) => pausarRotacion(map, false));
  };
  const abrirFicha = (f: Ficha, lugar: maplibregl.LngLat) => {
    pedido++;
    popup.remove();
    cerrarConflicto(false);
    cerrarPais();
    for (const h of HOJAS) if (movil() || !$(h).classList.contains("hoja-izq")) cerrarHoja(h);
    fichaAbierta = true;
    document.title = `${f.titulo} · ${TITULO}`;
    repintar(f.clave, () => renderFicha(panel, f, { enlace: () => void copiarEnlace(), cerrar: cerrarFicha, pais: (iso) => void abrirPais(iso, "regiones") }));
    // Con dos hojas en una pantalla mediana apenas queda mapa a la vista.
    if (innerWidth < 1280) cerrarHoja("hoja-capas");
    entrarEnPanel();
    conMapa((map) => {
      pausarRotacion(map, true);
      const { x, y } = map.project(lugar);
      if (movil() ? y > innerHeight * 0.35 : x > innerWidth - 560) deslizarA(map, lugar, movil() ? [0, -innerHeight * 0.28] : [-190, 0]);
    });
  };
  // Para pulsar en un país basta con pedir los contornos cuando el mapa ya se ve; las capas que colorean países no esperan.
  conMapa((map) => map.once("idle", () => void contornos()));

  // Zonas de todos los conflictos, siempre a la vista.
  const zonas = new Map<string, Zonas>();
  /** Se está viendo el frente de una fecha pasada. */
  let enHistoria = false;
  const pintarZonas = () =>
    conMapa((map) =>
      showZones(
        map,
        conflictos.flatMap((c) => {
          const z = zonas.get(c.id);
          if (!z) return [];
          // Con el frente en una fecha pasada, las zonas que se mueven las dibuja showHistoria.
          const quietas = enHistoria && c.id === actual ? { ...z, features: z.features.filter((f) => !FACCIONES_FRENTE.has(f.properties.faccion)) } : z;
          return [{ conflicto: c, zonas: quietas }];
        }),
        actual,
      ),
    );
  let zonasListas = false;
  void cargar<Record<string, Zonas>>("zonas.json").then((todas) => {
    for (const [id, z] of Object.entries(todas ?? {})) zonas.set(id, z);
    zonasListas = true;
    pintarZonas();
    // Si el panel se abrió antes de que llegaran las zonas, se repinta con su leyenda.
    const c = conflictos.find((x) => x.id === actual);
    if (c) void pintarPanel(c);
  });

  const abrirEvento = (e: Evento, volar: boolean) => {
    const c = conflictos.find((x) => x.id === e.conflicto) ?? null;
    if (sinMapa) return $("aviso-mapa").replaceChildren(fichaEvento(e, now, c, (id) => void seleccionar(id)));
    conMapa((map) => {
      if (volar) flyToPoint(map, e.lon, e.lat, 7, hueco());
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
    pedido++;
    cerrarFrente();
    ocultarPanel();
    marcarChip(chips, menu, null);
    history.replaceState(null, "", sinPanel());
    pintarZonas();
    apartarSucesos();
    conMapa((map) => {
      pausarRotacion(map, false);
      if (volverAlMundo) flyHome(map);
    });
  };

  // El frente del conflicto abierto: ciudades, ritmo, direcciones de ataque e historia. Hoy solo lo tiene Ucrania.
  const frentes = conMemoria((id) => cargar<Frente>(`frente/${id}.json`));
  const historias = conMemoria((id) => cargar<{ pasos: PasoFrente[] }>(`frente/${id}-historia.json`));
  /** Una sola sección por conflicto abierto: al repintar el panel no se pierde la fecha elegida. */
  let frente: ({ id: string } & SeccionFrente) | null = null;
  const verPaso = (c: Conflicto, paso: PasoFrente | null, hoy: PasoFrente | null) => {
    const cambia = enHistoria !== (paso !== null);
    enHistoria = paso !== null;
    if (paso) popup.remove();
    if (cambia) pintarZonas();
    conMapa((map) => showHistoria(map, paso, hoy, c.facciones.find((f) => f.id === "rusia")?.color));
  };
  const cerrarFrente = () => {
    if (!frente) return;
    frente.parar();
    frente = null;
    enHistoria = false;
    conMapa((map) => {
      showHistoria(map, null, null);
      showAtaques(map, []);
    });
  };
  const abrirFrente = async (c: Conflicto) => {
    if (!CON_FRENTE.has(c.id) || frente?.id === c.id) return;
    const f = await frentes(c.id);
    // Mientras llegaba se ha podido cerrar el panel, o abrir otra vez este mismo conflicto.
    if (!f || actual !== c.id || frente) return;
    const seccion = seccionFrente(f, {
      onCiudad: (x) => conMapa((map) => flyToBox(map, [x.lon - 0.2, x.lat - 0.13, x.lon + 0.2, x.lat + 0.13], margen(), 10)),
      onPaso: (paso, hoy) => verPaso(c, paso, hoy),
    });
    frente = { id: c.id, ...seccion };
    conMapa((map) => showAtaques(map, frente?.id === c.id ? f.ataques : []));
    void historias(c.id).then((h) => seccion.ponerHistoria(h?.pasos ?? null));
  };
  const cifras = conMemoria(() => cargar<Record<string, Cifras[]>>("live/cifras.json"));

  const detalles = conMemoria((id) => cargar<Detalle[]>(`detalle/${id}.json`));
  let noticiasConflicto = conMemoria((id) => cargar<Noticia[]>(`live/news/${id}.json`));
  const pintarPanel = async (c: Conflicto) => {
    // Se pinta enseguida con lo que hay y se completa cuando llega el resto.
    let noticias: Noticia[] | null | undefined;
    let detalle: Detalle[] | null | undefined;
    let balance: Cifras[] | undefined;
    const pintar = () => {
      if (actual !== c.id) return;
      repintar(c.id, () =>
        renderPanel(panel, {
          conflicto: c,
          zonas: zonasListas ? (zonas.get(c.id) ?? null) : undefined,
          noticias,
          eventos: actividad().get(c.id) ?? 0,
          porCategoria: categoriasDe(c.id),
          cifras: balance,
          frente: frente?.id === c.id ? frente.nodo : null,
          ventana: ventana(),
          now,
          detalle,
          onZona: (z) => conMapa((map) => flyToBox(map, z.encuadre, margen(), 9)),
          onEnlace: () => void copiarEnlace(),
          onClose: () => cerrarConflicto(false),
        }),
      );
    };
    if (panel.hidden || clavePanel !== c.id) pintar();
    const [n, d, b] = await Promise.all([noticiasConflicto(c.id), detalles(c.id), cifras("todas"), abrirFrente(c)]);
    [noticias, detalle, balance] = [n, d, b?.[c.id]];
    pintar();
  };

  const fichas = conMemoria((iso) => cargar<Pais>(`fichas/${iso}.json`));
  const zonasPais = conMemoria((iso) => cargar<ZonasPais>(`paises/${iso}.geojson`));
  const cerrarPais = () => {
    if (!paisAbierto) return;
    paisAbierto = null;
    pedido++;
    ocultarPanel();
    history.replaceState(null, "", sinPanel());
    conMapa((map) => {
      showPais(map, null, null);
      pausarRotacion(map, false);
    });
  };
  let noticiasPais = conMemoria((iso) => cargar<Noticia[]>(`live/news/paises/${iso}.json`));
  const pintarPais = (noticias?: Noticia[] | null) => {
    if (!paisAbierto) return;
    const { pais, vista } = paisAbierto;
    history.replaceState(null, "", `#pais-${pais.iso}${vista === "gobierno" ? "/gobierno" : ""}`);
    document.title = `${pais.nombre} · ${TITULO}`;
    repintar(`pais-${pais.iso}/${vista}`, () =>
      renderPais(panel, {
        pais,
        vista,
        now,
        noticias,
        onVista: (v) => {
          if (paisAbierto) paisAbierto.vista = v;
          completarPais();
        },
        onRegion: (r) => r.encuadre && conMapa((map) => flyToBox(map, r.encuadre!, margen(), 8)),
        onEnlace: () => void copiarEnlace(),
        onClose: cerrarPais,
      }),
    );
  };
  /** Pinta la ficha y la completa con sus noticias cuando llegan. */
  const completarPais = () => {
    if (!paisAbierto) return;
    const { iso } = paisAbierto.pais;
    if (clavePanel !== `pais-${iso}/${paisAbierto.vista}` || panel.hidden) pintarPais();
    void noticiasPais(iso).then((n) => {
      if (paisAbierto?.pais.iso === iso && paisAbierto.vista === "regiones") pintarPais(n);
    });
  };
  const abrirPais = async (iso: string, vista: "regiones" | "gobierno", enfocar = true) => {
    const turno = ++pedido;
    await paisesListos;
    if (paises.length && !paises.some((p) => p.iso === iso)) return;
    const pais = await fichas(iso);
    if (turno !== pedido) return;
    if (!pais) return avisar($("aviso"), "No se ha podido cargar la ficha del país. Compruebe la conexión.");
    popup.remove();
    cerrarConflicto(false);
    cerrarFicha();
    for (const h of HOJAS) if (movil() || !$(h).classList.contains("hoja-izq")) cerrarHoja(h);
    const mismo = paisAbierto?.pais.iso === iso;
    paisAbierto = { pais, vista };
    completarPais();
    if (enfocar) entrarEnPanel();
    if (!mismo) conMapa((map) => flyToBox(map, pais.encuadre, margen(), 7));
    const z = await zonasPais(iso);
    if (paisAbierto?.pais.iso === iso) conMapa((map) => showPais(map, pais, z));
  };

  const seleccionar = async (id: string, enfocar = true) => {
    const c = conflictos.find((x) => x.id === id);
    if (!c) return;
    pedido++;
    cerrarPais();
    cerrarFicha();
    if (actual !== id) cerrarFrente();
    actual = id;
    apartarSucesos();
    popup.remove();
    for (const h of HOJAS) if (movil() || !$(h).classList.contains("hoja-izq")) cerrarHoja(h);
    marcarChip(chips, menu, id);
    history.replaceState(null, "", `#${id}`);
    document.title = `${c.nombre} · ${TITULO}`;
    pintarZonas();
    conMapa((map) => flyToConflict(map, c, margen()));
    const pintado = pintarPanel(c);
    if (enfocar) entrarEnPanel();
    await pintado;
  };

  const ventana = () => HORAS.find((h) => h.horas === filtro.horas)!.etiqueta;
  /** Eventos de cada conflicto con los filtros puestos. */
  const actividad = () => {
    const n = new Map<string, number>();
    for (const e of visibles()) if (e.conflicto) n.set(e.conflicto, (n.get(e.conflicto) ?? 0) + e.n);
    return n;
  };
  /** Eventos de un conflicto por categoría, con los filtros puestos. */
  const categoriasDe = (id: string) => {
    const n = new Map<Categoria, number>();
    for (const e of visibles()) if (e.conflicto === id) n.set(e.cat, (n.get(e.cat) ?? 0) + e.n);
    return n;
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
    renderAlertas($("alertas"), sinEventos ? null : graves, now, (e) => {
      if (movil()) cerrarHoja("hoja-alertas");
      abrirEvento(e, true);
    });
    marcarActividad(menu, actividad(), ventana());
    renderCinta($("cinta"), sinEventos ? null : paraCinta(evs), (e) => abrirEvento(e, true));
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
      conMapa((map) => flyToPoint(map, lon, lat, 8, hueco()));
    },
    (iso) => void abrirPais(iso, "regiones"),
  );
  $("marca").addEventListener("click", (e) => {
    e.preventDefault();
    popup.remove();
    cerrarPais();
    cerrarFicha();
    if (actual) cerrarConflicto(true);
    else conMapa(flyHome);
  });
  addEventListener("keydown", (e) => {
    // «/» abre el buscador, salvo si se está escribiendo.
    if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target instanceof HTMLInputElement)) {
      e.preventDefault();
      abrirHoja("hoja-buscar");
      return;
    }
    if (e.key !== "Escape") return;
    // Se cierra solo lo que está encima: el desplegable, la ficha de un evento, las hojas y, por último, el panel.
    if (!menu.hidden) return cerrarMenu(chips, menu, true);
    if (popup.isOpen()) return void popup.remove();
    const abiertas = HOJAS.filter((h) => !$(h).hidden);
    if (abiertas.length) return abiertas.forEach(cerrarHoja);
    if (actual) cerrarConflicto(false);
    cerrarPais();
    cerrarFicha();
  });

  actualizar();
  capas.pintar();
  // Enlaces: #<conflicto>, #pais-<iso>, #pais-<iso>/gobierno o #capas=<capa>,<capa>.
  const seguirEnlace = (alAbrir = false) => {
    const id = idDesdeHash(location.hash);
    const enlacePais = id?.match(/^pais-([a-z]{2})(\/gobierno)?$/);
    const enlaceCapas = leerHashCapas(id);
    if (enlaceCapas) {
      cerrarConflicto(false);
      cerrarPais();
      cerrarFicha();
      // Los nombres de los países salen en las leyendas.
      void paisesListos.then(() => capas.poner(enlaceCapas.activas, enlaceCapas.recurso));
      if (!movil()) abrirHoja("hoja-capas");
    } else if (enlacePais) void abrirPais(enlacePais[1], enlacePais[2] ? "gobierno" : "regiones", !alAbrir);
    else if (id && id !== actual) void seleccionar(id, !alAbrir);
    else if (!id) {
      cerrarConflicto(false);
      cerrarPais();
    }
  };
  addEventListener("hashchange", () => seguirEnlace());
  seguirEnlace(true);

  // Con la página abierta: la hora de la cabecera avanza y, si se han publicado datos nuevos, entran sin recargar.
  let revisado = Date.now();
  let revisando = false;
  const revisar = async () => {
    if (revisando || document.hidden || !navigator.onLine) return;
    revisando = true;
    revisado = Date.now();
    try {
      const nueva = await cargar<Meta>("live/meta.json");
      if (!nueva || (nueva.actualizado === meta?.actualizado && todos.length)) return;
      const evs = await cargar<Evento[]>("live/events.json");
      if (!evs) return;
      meta = nueva;
      now = new Date();
      ponerEventos(evs);
      noticiasConflicto = conMemoria((id) => cargar<Noticia[]>(`live/news/${id}.json`));
      noticiasPais = conMemoria((iso) => cargar<Noticia[]>(`live/news/paises/${iso}.json`));
      actualizar();
      completarPais();
      capas.refrescar();
      avisar($("aviso"), "Han llegado datos nuevos.");
    } finally {
      revisando = false;
      cabecera();
    }
  };
  const latido = () => {
    if (document.hidden) return;
    cabecera();
    if (Date.now() - revisado >= REVISAR_MS) void revisar();
  };
  setInterval(latido, 60_000);
  document.addEventListener("visibilitychange", latido);
  addEventListener("offline", cabecera);
  addEventListener("online", () => {
    cabecera();
    void revisar();
  });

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
