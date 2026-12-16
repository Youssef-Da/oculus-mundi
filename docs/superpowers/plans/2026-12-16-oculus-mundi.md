# Oculus Mundi Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Web pública con un globo MapLibre que muestra los conflictos armados activos, sus zonas de control (mantenidas a mano) y eventos y noticias de GDELT actualizados cada hora.

**Architecture:** Sitio estático Vite + TypeScript desplegado en GitHub Pages por un workflow horario. El workflow ejecuta `scripts/update-data.ts`, que descarga GDELT, lo fusiona con el `events.json` ya publicado (ventana de 48 h) y escribe `public/data/live/`, que nunca se versiona. Los datos editoriales (`public/data/conflicts.json`, `public/data/zones/*.geojson`) sí están en git.

**Tech Stack:** Node 22 (vía `mise.toml`), Vite, TypeScript, MapLibre GL ≥ 5 (proyección `globe`), fflate (descomprimir los zip de GDELT), Vitest, tsx, GitHub Actions, GitHub Pages, gitleaks.

**Spec:** `docs/superpowers/specs/2026-12-16-oculus-mundi-design.md`

## Global Constraints

- Repositorio público `Youssef-Da/oculus-mundi`.
- Commits solo con la identidad git del usuario, en español, **sin** `Co-Authored-By` ni ninguna mención a Claude o IA (preferencia del usuario, prevalece sobre la atribución por defecto).
- Ninguna clave, token ni secreto en el repo ni en el código servido. Solo `GITHUB_TOKEN` automático en los workflows.
- Servicios únicamente sin clave: GDELT, OpenFreeMap (`https://tiles.openfreemap.org/styles/dark`), GitHub Pages/Actions.
- La DOC API de GDELT exige **≥ 5 s entre peticiones**: esperar 6 s entre conflictos.
- Interfaz en español. Textos y colores neutrales.
- Toda zona muestra "Zonas actualizadas el <fecha>" y sus fuentes. El pie de página dice que las zonas son aproximadas y los datos automáticos no están verificados.
- Ventana de eventos: 48 h. Noticias: máx. 20 por conflicto, solo `Spanish` y `English`, español primero.
- Atribución visible: © OpenStreetMap, OpenFreeMap, GDELT Project.

## Review Focus

1. GDELT caído o con respuesta no JSON (la DOC API devuelve texto plano al limitar el ritmo) → se conservan los datos previos y `meta.json` registra el fallo; la web muestra "datos de hace X h".
2. Primer despliegue: aún no existe `events.json` publicado (404) → empezar con lista vacía sin fallar.
3. Evento dentro de dos encuadres solapados (p. ej. Siria/Gaza) → se asigna al encuadre de menor área.
4. Filas CSV truncadas o sin coordenadas → se descartan sin romper el parseo.
5. Conflicto sin fichero de zonas o sin noticias → el panel muestra "Sin datos" en vez de romperse.

---

### Task 1: Esqueleto del proyecto y repositorio público

**Files:**
- Create: `mise.toml` (`[tools] node = "22"`), `package.json`, `tsconfig.json`, `vite.config.ts` (`base: "/oculus-mundi/"`), `index.html`, `src/main.ts`, `.gitignore` (`node_modules`, `dist`, `public/data/live`), `LICENSE` (MIT, titular "Youssef-Da"), `README.md` (título, una línea, "en construcción")
- Create: `.github/workflows/secrets-check.yml` (gitleaks/gitleaks-action@v2 en push y PR)

- [ ] **Step 1:** `mise install` en el proyecto; `npm init -y`; instalar `maplibre-gl fflate` y en dev `vite typescript vitest tsx @types/geojson`. Scripts: `dev`, `build` (`tsc --noEmit && vite build`), `test` (`vitest run`), `update-data` (`tsx scripts/update-data.ts`).
- [ ] **Step 2:** `npm run build` → termina sin errores.
- [ ] **Step 3:** `git init -b main`; commit con la spec, el plan y el esqueleto: `git commit -m "Estructura inicial del proyecto"`.
- [ ] **Step 4:** `gh repo create Youssef-Da/oculus-mundi --public --source . --push --description "Mapa mundial de conflictos armados activos"`. Verificar: `gh repo view Youssef-Da/oculus-mundi --json visibility` → `PUBLIC`.

### Task 2: Tipos y validación de datos editoriales

**Files:**
- Create: `src/types.ts`, `scripts/lib/validate.ts`
- Test: `tests/validate.test.ts`

**Interfaces:**
- Produces (`src/types.ts`):
  ```ts
  type Intensidad = "alta" | "media" | "baja";
  interface Faccion { id: string; nombre: string; color: string /* #rrggbb */ }
  interface Conflicto { id: string; nombre: string; paises: string[]; centro: [number, number];
    encuadre: [number, number, number, number] /* [oeste, sur, este, norte] */; intensidad: Intensidad;
    resumen: string; facciones: Faccion[]; terminos_gdelt: string; zonas_actualizadas: string /* YYYY-MM-DD */;
    fuentes_zonas: { titulo: string; url: string }[] }
  // Zonas: FeatureCollection<Polygon|MultiPolygon, { faccion: string; estado?: "disputada" }>
  interface Evento { id: string; fecha: string /* ISO */; lat: number; lon: number; codigo: string;
    lugar: string; actores: string; url: string; conflicto: string }
  interface Noticia { titulo: string; medio: string; fecha: string /* ISO */; idioma: "es" | "en"; url: string }
  interface Meta { actualizado: string; ok: boolean; errores: string[]; eventos_24h: number; eventos_48h: number }
  ```
- Produces (`scripts/lib/validate.ts`): `validateConflicts(data: unknown): string[]` and `validateZones(conflict: Conflicto, fc: unknown): string[]` (devuelven la lista de errores; vacía = válido).

- [ ] **Step 1: Tests:** `validateConflicts` devuelve `[]` para un conflicto válido; da error con un `id` duplicado, un color que no sea `#rrggbb`, un `encuadre` con oeste ≥ este o sur ≥ norte, y una `zonas_actualizadas` que no sea fecha. `validateZones` da error si una feature tiene una `faccion` que no está en `conflicto.facciones` o una geometría que no es Polygon/MultiPolygon.
- [ ] **Step 2:** `npx vitest run tests/validate.test.ts` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Tests → PASS. Añadir `tests/data.test.ts`, que valida los ficheros reales de `public/data/` si existen (lo aprovecha la Tarea 7).
- [ ] **Step 5:** `git commit -m "Tipos y validación de los datos de conflictos"`

### Task 3: Eventos de GDELT

**Files:**
- Create: `scripts/lib/events.ts`
- Test: `tests/events.test.ts`

**Interfaces:**
- Consumes: `Conflicto`, `Evento`.
- Produces:
  - `exportUrls(lastUpdateTxt: string, count = 4): string[]` → la URL `.export.CSV.zip` de la línea de `lastupdate.txt` más las `count-1` anteriores (se restan 15 min a la marca `YYYYMMDDHHMMSS`), con `https://`.
  - `parseEventsCsv(text: string): Omit<Evento, "conflicto">[]`
  - `assignConflicts(evs, conflicts: Conflicto[]): Evento[]` (descarta los que no caen en ningún encuadre)
  - `mergeWindow(prev: Evento[], next: Evento[], now: Date, hours = 48): Evento[]` (deduplica por `id`, descarta los más antiguos que la ventana y ordena del más reciente al más antiguo)

Columnas (separadas por tabulador, 61 por fila; comprobado en `20261216130000.export.CSV`): `0` GLOBALEVENTID → `id`, `6` Actor1Name, `16` Actor2Name → `actores` ("A — B", omitiendo los vacíos), `26` EventCode → `codigo`, `28` EventRootCode (se conservan `18`, `19`, `20`), `52` ActionGeo_FullName → `lugar`, `56` lat, `57` lon, `59` DATEADDED (`YYYYMMDDHHMMSS`, UTC) → `fecha` ISO, `60` SOURCEURL → `url`.

- [ ] **Step 1: Tests:** `exportUrls` sobre `"1 x http://data.gdeltproject.org/gdeltv2/20261216130000.export.CSV.zip\n..."` da `[…130000, …124500, …123000, …121500]` en https. `parseEventsCsv` conserva una fila de raíz `19` y descarta una de raíz `03`, una con lat vacía y una con menos de 61 columnas; `fecha` es `"2026-12-16T13:00:00.000Z"`. `assignConflicts` asigna un punto dentro de dos encuadres al de menor área. `mergeWindow` deduplica, quita los de hace más de 48 h y los ordena de más reciente a más antiguo.
- [ ] **Step 2:** Tests → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Tests → PASS.
- [ ] **Step 5:** `git commit -m "Procesado de eventos de GDELT"`

### Task 4: Noticias de GDELT

**Files:**
- Create: `scripts/lib/news.ts`
- Test: `tests/news.test.ts`

**Interfaces:**
- Produces:
  - `docUrl(terms: string): string` → `https://api.gdeltproject.org/api/v2/doc/doc?query=<encodeURIComponent(terms)>&mode=artlist&maxrecords=75&format=json&timespan=72h&sort=datedesc`
  - `parseArticles(body: string): Noticia[]`: lanza un `Error` si el cuerpo no es JSON (aviso de límite de ritmo). Conserva solo `language` `"Spanish"`→`es` y `"English"`→`en`. `seendate` `20261216T053000Z` pasa a ISO. Deduplica por título normalizado (minúsculas, sin el sufijo " – Medio" / " - Medio", espacios colapsados). Ordena con `es` primero y después por fecha descendente. Devuelve como mucho 20.

- [ ] **Step 1: Tests:** cubren todo lo anterior, con el texto de límite de ritmo real ("Please limit requests to one every 5 seconds…") como caso de error.
- [ ] **Step 2:** Tests → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Tests → PASS.
- [ ] **Step 5:** `git commit -m "Procesado de noticias de GDELT"`

### Task 5: Script de actualización

**Files:**
- Create: `scripts/update-data.ts`
- Test: `tests/update-data.test.ts`

**Interfaces:**
- Consumes: Tareas 2–4.
- Produces: `runUpdate(opts: { fetch: typeof fetch; now: Date; prevBase: string | null; outDir: string; dataDir: string; delayMs: number }): Promise<Meta>`. Al ejecutarse como CLI: `prevBase = process.env.PAGES_URL ?? null`, `outDir = public/data/live`, `dataDir = public/data`, `delayMs = 6000`.

Comportamiento: lee y valida `conflicts.json` (si no es válido, aborta con código ≠ 0). Pide `lastupdate.txt`, descarga los 4 zip, los descomprime con `fflate.unzipSync`, los parsea, los asigna y los fusiona con `<prevBase>/data/live/events.json` (un 404 o un error se tratan como `[]`). Escribe `events.json`. Por cada conflicto, pide noticias esperando `delayMs` entre peticiones; si falla, reutiliza `<prevBase>/data/live/news/<id>.json` y añade el error a `meta.errores`. Escribe `news/<id>.json` y `meta.json` (`ok = errores.length === 0`). Si falla la parte de eventos, reutiliza los eventos previos con `mergeWindow` (para que los antiguos caduquen) y registra el error.

- [ ] **Step 1: Tests** con un `fetch` falso y un directorio temporal: (a) camino feliz, que escribe `events.json`, `news/<id>.json` y `meta.json` con `ok: true`; (b) el `events.json` previo da 404, se empieza vacío y `ok: true`; (c) la DOC API responde con el texto de límite de ritmo para un conflicto, se usan las noticias previas, `ok: false` y el error queda en `errores`; (d) `lastupdate.txt` falla, los eventos previos se conservan y se filtran a 48 h.
- [ ] **Step 2:** Tests → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Tests → PASS. Prueba real: `npm run update-data` con un `conflicts.json` provisional de un solo conflicto. Termina con `ok: true` y eventos > 0.
- [ ] **Step 5:** `git commit -m "Script de actualización horaria de datos"`

### Task 6: Mapa y estilo

**Files:**
- Create: `src/map.ts`, `src/style.css`
- Modify: `src/main.ts`, `index.html`

**Interfaces:**
- Produces (`src/map.ts`):
  - `createMap(container: HTMLElement): Promise<maplibregl.Map>`: estilo `https://tiles.openfreemap.org/styles/dark`, `projection: { type: "globe" }` una vez cargado el estilo, cielo/atmósfera con brillo, rotación lenta que se para con cualquier interacción y se reanuda tras 20 s sin tocar el mapa.
  - `showConflictMarkers(map, conflicts: Conflicto[], onSelect: (id: string) => void): void`: un marcador por conflicto en `centro`, con un halo que pulsa según la intensidad.
  - `showZones(map, conflict: Conflicto, fc): void`: relleno con el color de la facción (opacidad 0.35) y borde. Las features con `estado: "disputada"` llevan trama rayada. Sustituye las zonas mostradas antes.
  - `showEvents(map, events: Evento[], onClick: (e: Evento) => void): void`: capa de círculos con pulso suave.
  - `flyToConflict(map, c: Conflicto): void`: `fitBounds(encuadre)`.

- [ ] **Step 1:** Implementar. Dirección estética: sala de operaciones; fondo `#05070a`, un acento ámbar, cifras en monoespaciada y títulos en una fuente condensada (se elige en la implementación, servida desde el propio repo, sin CDN de terceros que rastreen).
- [ ] **Step 2:** `npm run dev` y comprobar en el navegador: el globo carga y rota; al acercarse se ve el mapa de calles; la consola sale sin errores.
- [ ] **Step 3:** `git commit -m "Globo con MapLibre y estilo visual"`

### Task 7: Datos de conflictos y zonas

**Files:**
- Create: `public/data/conflicts.json`, `public/data/zones/<id>.geojson` (uno por conflicto)

- [ ] **Step 1:** Por cada conflicto propuesto (Ucrania–Rusia, Sudán, Gaza, Myanmar, Sahel, RD Congo, Yemen, Siria, Haití, Somalia), buscar en fuentes actuales (dic. 2026) si sigue activo y cuál es su control territorial. Descartar o añadir según lo que se encuentre.
- [ ] **Step 2:** Escribir el registro y las zonas: polígonos aproximados a nivel regional o provincial, resumen neutral, `zonas_actualizadas` = fecha de la fuente más reciente y `fuentes_zonas` con enlaces. En Haití, donde el control no es territorial clásico, se marca como zona disputada la parte de Puerto Príncipe y alrededores bajo control de bandas.
- [ ] **Step 3:** `npm test` → `tests/data.test.ts` pasa con los ficheros reales.
- [ ] **Step 4:** `git commit -m "Conflictos iniciales y zonas de control"`

### Task 8: Interfaz: lista, panel, cabecera, pie y móvil

**Files:**
- Create: `src/ui/header.ts`, `src/ui/list.ts`, `src/ui/panel.ts`, `src/ui/footer.ts`, `src/lib/time.ts`
- Test: `tests/time.test.ts`
- Modify: `src/main.ts`, `src/style.css`

**Interfaces:**
- Produces: `timeAgo(iso: string, now: Date): string` ("hace 5 min", "hace 3 h", "hace 2 días"); `formatDate(iso: string): string` ("12 dic 2026").
- `main.ts` carga `data/conflicts.json`, `data/live/meta.json`, `data/live/events.json` y, cuando se pide, `data/zones/<id>.geojson` y `data/live/news/<id>.json`. Si alguno falla, el panel muestra "Sin datos" para esa sección.

- [ ] **Step 1: Tests** de `timeAgo` en los tres rangos y de `formatDate`.
- [ ] **Step 2:** Tests → FAIL. Implementar. Tests → PASS.
- [ ] **Step 3:** Construir la UI según la spec:
  - Cabecera con nº de conflictos, eventos en 24 h y "act. hace X". Si `meta.actualizado` tiene más de 3 h, se muestra el aviso "Datos de hace X h".
  - Lista ordenada por intensidad.
  - Al seleccionar un conflicto, vuelo + panel con resumen, leyenda, "Zonas actualizadas el …", fuentes y noticias (titular, medio, hace X).
  - Al pulsar un evento, ventana emergente con lugar, actores, fecha y enlace.
  - Pie con aviso y atribuciones.
  - Por debajo de 768 px, la lista y el panel pasan a hojas inferiores.
- [ ] **Step 4:** Comprobar en el navegador a 1440 px y a 390 px: selección, vuelo, zonas, eventos, noticias, conflicto sin noticias ("Sin datos") y consola sin errores.
- [ ] **Step 5:** `git commit -m "Interfaz: lista de conflictos, panel y avisos"`

### Task 9: Despliegue horario y README

**Files:**
- Create: `.github/workflows/deploy.yml`
- Modify: `README.md`

- [ ] **Step 1:** `deploy.yml`:
  - Disparadores: `schedule: cron "7 * * * *"`, `push` a `main` y `workflow_dispatch`.
  - `permissions: { contents: read, pages: write, id-token: write }`; `concurrency: pages`.
  - Pasos: `actions/setup-node` con Node 22 → `npm ci` → `npm test` → `npm run update-data` con `PAGES_URL=https://youssef-da.github.io/oculus-mundi` → `npm run build` → `actions/upload-pages-artifact` (`dist`) → `actions/deploy-pages`.
  - El workflow no usa ningún secreto.
- [ ] **Step 2:** README en español: qué es, captura, de dónde salen los datos y con qué frecuencia, aviso de precisión, cómo ejecutarlo en local, licencias y atribuciones.
- [ ] **Step 3:** Activar Pages con origen Actions: `gh api -X POST repos/Youssef-Da/oculus-mundi/pages -f build_type=workflow`.
- [ ] **Step 4:** Commit `"Despliegue horario en GitHub Pages"`, push y `gh run watch` → éxito. Abrir `https://youssef-da.github.io/oculus-mundi/` y comprobar que carga con datos. Lanzar un segundo `workflow_dispatch` y comprobar que `events.json` conserva los eventos de la ejecución anterior.
- [ ] **Step 5:** `gh run list --workflow secrets-check.yml` → la última ejecución en verde.
