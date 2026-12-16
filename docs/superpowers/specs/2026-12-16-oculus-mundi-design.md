# Oculus Mundi — Diseño

Fecha: 2026-12-16 · Estado: pendiente de aprobación

## Intención

Una web pública, abierta en GitHub, que muestra los conflictos armados activos del mundo sobre un globo terráqueo. Desde lejos se ve el planeta con los conflictos marcados. Al acercarse a uno se ven las zonas que controla cada facción o gobierno, los eventos recientes y las noticias de la zona. Es para cualquiera que quiera entender de un vistazo dónde hay guerra hoy y cómo está cada frente. Inspiración: los "live maps" (Siria, Ucrania) y Conflict Radar.

## Objetivos

- Globo 3D que pasa sin cortes a un mapa detallado al hacer zoom.
- Lista de conflictos activos con intensidad, resumen y fecha de la última actualización.
- Zonas de control por facción, coloreadas, con leyenda y fecha visible ("Zonas actualizadas el …").
- Eventos violentos recientes (últimas 48 h) como puntos en el mapa.
- Noticias recientes por conflicto, enlazadas a su fuente original.
- Noticias y eventos actualizados de forma automática cada hora.
- Interfaz en español.

## No objetivos

- Frentes que se mueven solos: las zonas de control las mantiene Claude a mano, por conflicto.
- Cuentas de usuario, comentarios o envío de información por el público.
- Aplicación móvil nativa (la web sí funcionará en el móvil).
- Histórico completo; como mucho, el día de la última actualización de cada zona.

## Anti-objetivos (fracaso aunque funcione)

- Cualquier clave, token o secreto en el repositorio o en el código servido.
- Presentar zonas aproximadas como exactas, o datos sin fecha ni fuente.
- Tomar partido: colores y textos neutrales, sin "buenos" ni "malos".
- Necesitar un servidor de pago o mantenimiento manual para que la web siga viva.

## Restricciones

- Repositorio **público** en GitHub (cuenta `Youssef-Da`), nombre `oculus-mundi`.
- Commits solo con la identidad del usuario, sin ninguna mención a Claude (ni coautoría ni en los mensajes). Mensajes en español.
- Solo servicios gratuitos sin clave: GitHub Pages, GitHub Actions, GDELT, OpenFreeMap.
- Respetar las licencias: atribución de OpenStreetMap/OpenFreeMap, GDELT y la fuente de cada zona.

## Enfoques considerados

| | Enfoque | Ventajas | Inconvenientes |
|---|---|---|---|
| A | Globo cinematográfico (globe.gl / Three.js) | Muy vistoso desde lejos | Pierde detalle de cerca, que es justo lo que hace falta para ver las zonas |
| **B** | **Globo que se convierte en mapa (MapLibre GL, proyección globe)** | Planeta 3D de lejos y mapa con ciudades y carreteras de cerca; mapa base sin clave | Algo menos espectacular de lejos; se compensa con el estilo |
| C | Web con servidor y base de datos | Libertad total | Hosting de pago y secretos; contradice "sin claves" |

**Elegido: B**, por el usuario el 2026-12-16.

## Cómo se construye

### Arquitectura

Web estática (Vite + TypeScript + MapLibre GL v5) desplegada en GitHub Pages. Un workflow de GitHub Actions se ejecuta cada hora:

1. Descarga los datos nuevos de GDELT (ver abajo).
2. Los combina con los datos ya publicados (los descarga de la propia web desplegada) para mantener una ventana móvil de 48 h.
3. Compila la web y la publica en Pages con los datos dentro.

Los datos automáticos **no se suben como commits** (el repo no crece cada hora). Lo que sí se versiona en git es el código y los datos mantenidos a mano.

### Datos

**Mantenidos a mano (en git, `public/data/`):**

- `public/data/conflicts.json`: un registro por conflicto con `id`, `nombre`, `paises`, `centro` y `encuadre` (zoom), `intensidad` (alta / media / baja), `resumen` (2-3 frases neutrales), `facciones` (nombre + color), `terminos_gdelt` (consulta para las noticias), `zonas_actualizadas` (fecha) y `fuentes_zonas` (lista de enlaces).
- `public/data/zones/<id>.geojson`: polígonos de control por facción. Cada polígono lleva su `faccion` y, cuando aplica, `estado: "disputada"`. Precisión aproximada a nivel regional o provincial, extraída de fuentes públicas y citada.

**Automáticos (cada hora, generados en el workflow):**

- `events.json`: eventos de la base GDELT 2.0 Events (ficheros CSV publicados cada 15 min, sin clave). Se filtran los códigos CAMEO de violencia (raíces 18, 19 y 20) con coordenadas, se asignan al conflicto cuyo encuadre los contiene, se descartan duplicados y se guardan las últimas 48 h.
- `news/<id>.json`: los ~20 artículos más recientes por conflicto, sacados de la GDELT DOC 2.0 API (modo `artlist`) con sus `terminos_gdelt`. Incluye titular, medio, fecha, idioma y enlace.
- `meta.json`: hora de la última actualización correcta y recuentos.

Si GDELT falla en una ejecución, se reutilizan los datos anteriores y la web lo indica ("datos de hace X h").

### Conflictos iniciales (propuesta)

Ucrania–Rusia, Sudán (SAF vs RSF), Gaza / Israel–Palestina, Myanmar, Sahel (Malí y Burkina Faso), RD del Congo (M23), Yemen, Siria, Haití y Somalia. **Antes de dibujarlos hay que verificar en fuentes actuales** que siguen activos y cómo están a la fecha de construcción. La lista final puede cambiar.

### Interfaz

```
┌──────────────────────────────────────────────────────────────────┐
│ ◉ OCULUS MUNDI   10 conflictos · 1.240 eventos 24 h · act. 14:00 │
├──────────────┬───────────────────────────────────┬───────────────┤
│ CONFLICTOS   │                                   │ SUDÁN         │
│ ● Ucrania    │          (globo / mapa)           │ Resumen…      │
│ ● Sudán   ◀  │                                   │ Leyenda       │
│ ● Gaza       │   zonas coloreadas + puntos       │ Zonas: 12 dic │
│ ● Myanmar    │                                   │ ── Noticias ──│
│ …            │                                   │ titular · medio│
└──────────────┴───────────────────────────────────┴───────────────┘
```

- Estilo oscuro tipo sala de operaciones: fondo casi negro, atmósfera del globo con brillo, tipografía monoespaciada para cifras, un color de acento. Rotación lenta del globo cuando no se toca.
- Al pulsar un conflicto (en la lista o en su marcador), el mapa vuela a su encuadre y se abre el panel derecho con el resumen, la leyenda de facciones, la fecha de las zonas, las fuentes y las noticias.
- Puntos de eventos con un pulso suave. Al pulsar uno se ve el tipo, la fecha y el enlace a la noticia de origen.
- Pie de página con aviso: zonas aproximadas, datos automáticos sin verificar, atribuciones.
- Móvil: la lista y el panel pasan a hojas que se deslizan desde abajo.

### Seguridad y mantenimiento

- No hay secretos: el workflow solo usa el `GITHUB_TOKEN` automático para publicar en Pages. Se añade un paso de CI con gitleaks que falla si aparece algo parecido a una clave.
- GitHub desactiva los workflows programados tras 60 días sin actividad en el repo. Las actualizaciones de zonas lo evitan; si no hay, la web avisa de que los datos son antiguos.
- Las actualizaciones de zonas las hace Claude cuando el usuario lo pide (por ejemplo "actualiza Oculus Mundi"): revisa fuentes, edita los GeoJSON y la fecha, y hace commit.

### Pruebas

Pruebas unitarias (Vitest) del pipeline de datos: parseo del CSV de GDELT, filtro CAMEO, asignación a conflictos, ventana de 48 h y validación del esquema de `conflicts.json` y de los GeoJSON. Comprobación visual de la web en un navegador antes de cada entrega.

### Licencia

Sin licencia por ahora (decisión del usuario, 16 dic 2026). Los datos citan su fuente y licencia en el README y en la web.

## Decisiones dejadas al constructor (llamadas de Claude)

- Paleta exacta, tipografías y animaciones dentro del estilo descrito.
- Intensidad (alta / media / baja): editorial en `conflicts.json`; la web muestra además el recuento de eventos de 48 h.
- Cuántos artículos por conflicto y cómo deduplicar titulares repetidos.
- Idioma de las noticias: español e inglés, con el español primero.
- Estructura interna del código y de los componentes.
