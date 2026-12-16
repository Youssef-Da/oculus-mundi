<p align="center">
  <img src="docs/img/banner.png" alt="Oculus Mundi: globo terráqueo con los conflictos armados activos, sus zonas de control y los eventos violentos de las últimas 24 horas" width="100%">
</p>

<p align="center">
  <b>Mapa mundial de los conflictos armados activos, actualizado cada hora.</b><br>
  Zonas de control por facción, eventos violentos de las últimas 48 horas y noticias de cada conflicto, sobre un globo que se convierte en mapa detallado al acercarse.
</p>

<p align="center">
  <a href="https://youssef-da.github.io/oculus-mundi/"><b>Abrir el mapa</b></a>
  &nbsp;&nbsp;
  <a href="https://github.com/Youssef-Da/oculus-mundi/actions/workflows/deploy.yml"><img src="https://github.com/Youssef-Da/oculus-mundi/actions/workflows/deploy.yml/badge.svg" alt="Estado de la actualización horaria"></a>
  <a href="https://github.com/Youssef-Da/oculus-mundi/actions/workflows/secrets-check.yml"><img src="https://github.com/Youssef-Da/oculus-mundi/actions/workflows/secrets-check.yml/badge.svg" alt="Comprobación de secretos"></a>
</p>

## Qué es

**Oculus Mundi** ("el ojo del mundo") reúne en un solo mapa lo que hoy está pasando en las guerras del planeta. Desde lejos se ve la Tierra con cada conflicto marcado; al pulsar uno, el mapa vuela hasta allí y muestra:

- **Quién controla qué**: el territorio de cada facción, con las zonas disputadas rayadas, la fecha de la última revisión y las fuentes usadas.
- **Qué ha pasado**: los ataques, combates y masacres registrados en las últimas 48 horas, como puntos que se apagan con el tiempo. Cada punto enlaza a la noticia de origen.
- **Qué se cuenta**: las últimas noticias del conflicto en español e inglés.

<p align="center">
  <img src="docs/img/sudan.png" alt="Sudán en Oculus Mundi: territorio del Ejército, de las RSF y del SPLM-N, con eventos y noticias recientes" width="100%">
</p>

<table>
  <tr>
    <td width="68%"><img src="docs/img/ucrania.png" alt="Ucrania: territorio ocupado por Rusia, eventos y noticias"></td>
    <td width="32%"><img src="docs/img/movil.png" alt="Yemen en el móvil: mapa arriba y panel deslizante abajo"></td>
  </tr>
  <tr>
    <td align="center"><sub>Ucrania y Rusia: territorio ocupado y eventos de los últimos dos días</sub></td>
    <td align="center"><sub>En el móvil, el panel se desliza desde abajo</sub></td>
  </tr>
</table>

## Conflictos que sigue

| Conflicto | Qué muestra el mapa |
|---|---|
| **Ucrania y Rusia** | Territorio ocupado por Rusia, Crimea incluida |
| **Guerra de Irán** | Ataques en Irán, Israel y el Golfo (guerra sin frente terrestre) |
| **Gaza** | Línea Amarilla: zona bajo control israelí y zona bajo Hamás |
| **Sudán** | Ejército (SAF), Fuerzas de Apoyo Rápido (RSF) y SPLM-N |
| **Myanmar** | Ejército de Arakán y zonas de la resistencia |
| **Sahel central** | Áreas de dominio del JNIM y del Estado Islámico en Malí, Burkina Faso y Níger |
| **Este de RD Congo** | Territorio de la alianza AFC/M23 en los Kivus |
| **Yemen** | Hutíes y fuerzas progubernamentales |
| **Siria** | Suwayda y la zona ocupada por Israel en el sur |
| **Haití** | Barrios y carreteras bajo control de las bandas |
| **Somalia** | Área rural dominada por Al Shabab |
| **Norte de Nigeria** | ISWAP, Boko Haram y bandas armadas del noroeste |

## Cómo se mantiene al día

```mermaid
flowchart LR
    G1[GDELT<br>eventos cada 15 min] --> A
    G2[GDELT<br>noticias] --> A
    P[Web ya publicada<br>ventana de 48 h] --> A
    A[GitHub Actions<br>cada hora] --> W[GitHub Pages<br>la web]
    Z[Zonas de control<br>revisadas a mano] --> A
```

Cada hora, un workflow de GitHub Actions:

1. descarga los ficheros de eventos de [GDELT](https://www.gdeltproject.org/) publicados desde la última actualización (si GitHub se salta alguna ejecución, recupera el hueco);
2. se queda con la violencia armada (códigos CAMEO 18, 19 y 20), la asigna a su conflicto y la combina con la ventana de 48 horas ya publicada;
3. pide las noticias de cada conflicto, respetando el límite de ritmo de GDELT;
4. compila la web y la publica en GitHub Pages.

Si GDELT falla, la web conserva los datos anteriores y lo avisa en la cabecera. Los datos automáticos no se guardan en el repositorio, así que no crece con cada actualización. **No hay ninguna clave ni secreto**: todo usa servicios abiertos, y cada cambio pasa por [gitleaks](https://github.com/gitleaks/gitleaks).

## Fuentes de datos

| Dato | Fuente | Frecuencia |
|---|---|---|
| Eventos violentos | [GDELT 2.0 Events](https://www.gdeltproject.org/) | Cada hora, automático |
| Noticias | [GDELT DOC 2.0 API](https://www.gdeltproject.org/) | Cada hora, automático |
| Zonas de control | Revisión manual de las fuentes citadas en cada conflicto | Periódica, con la fecha visible |
| Mapa base | [OpenFreeMap](https://openfreemap.org/) con datos de © [OpenStreetMap](https://www.openstreetmap.org/copyright) | — |

> [!IMPORTANT]
> Las zonas de control son **aproximadas** y se dibujan a escala regional. Los eventos y las noticias se recogen de forma automática y **no están verificados**: GDELT extrae lugares y actores de la prensa, con errores de ubicación y duplicados.

## Tecnología

[Vite](https://vite.dev/) y TypeScript, [MapLibre GL](https://maplibre.org/) con proyección de globo, Node para el script de datos, [Vitest](https://vitest.dev/) para las pruebas, y GitHub Actions y GitHub Pages para la actualización y la publicación.

```
oculus-mundi/
├── src/                     # la web: mapa, lista, panel y estilos
├── scripts/                 # descarga y procesado de GDELT
├── public/data/
│   ├── conflicts.json       # conflictos: resumen, facciones y fuentes
│   └── zones/*.geojson      # zonas de control de cada conflicto
├── tests/                   # pruebas, incluida la validación de los datos
└── .github/workflows/       # actualización horaria y comprobación de secretos
```

## Ejecutar en local

Hace falta Node 22.

```sh
git clone https://github.com/Youssef-Da/oculus-mundi.git
cd oculus-mundi
npm ci
npm run update-data   # descarga eventos y noticias en public/data/live
npm run dev
```

`npm test` ejecuta las pruebas, incluida la validación de los datos editoriales.

## Añadir o actualizar un conflicto

1. Edite su registro en `public/data/conflicts.json`: resumen, facciones con su color, `zonas_actualizadas` y `fuentes_zonas`.
2. Edite `public/data/zones/<id>.geojson`. Cada polígono lleva `faccion` y, si procede, `"estado": "disputada"`.
3. Ejecute `npm test` para validarlo.

<details>
<summary>Publicar una copia propia</summary>

En un repositorio nuevo, GitHub Pages debe usar GitHub Actions como origen **antes** del primer despliegue (Settings → Pages → Source: GitHub Actions), o bien:

```sh
gh api -X POST repos/<usuario>/<repo>/pages -f build_type=workflow
```

Cambie también `PAGES_URL` en `.github/workflows/deploy.yml`.

</details>
