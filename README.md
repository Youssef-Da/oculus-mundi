<p align="center">
  <img src="docs/img/globo.gif" alt="Oculus Mundi: el globo gira mostrando los conflictos armados activos, sus zonas de control y los eventos violentos de las últimas 24 horas" width="100%">
</p>

<h3 align="center">El ojo que vigila las guerras del mundo, actualizado cada hora.</h3>

<p align="center">
  <a href="https://youssef-da.github.io/oculus-mundi/"><img src="https://img.shields.io/badge/Abrir_el_mapa-f0a23b?style=for-the-badge&logo=googleearth&logoColor=0b1520" alt="Abrir el mapa"></a>
  <a href="#cómo-se-mantiene-al-día"><img src="https://img.shields.io/badge/Cómo_funciona-0b1520?style=for-the-badge&logo=githubactions&logoColor=86b6c6" alt="Cómo funciona"></a>
  <a href="#ejecutar-en-local"><img src="https://img.shields.io/badge/Ejecutar_en_local-0b1520?style=for-the-badge&logo=nodedotjs&logoColor=86b6c6" alt="Ejecutar en local"></a>
</p>

<p align="center">
  <a href="https://github.com/Youssef-Da/oculus-mundi/actions/workflows/deploy.yml"><img src="https://github.com/Youssef-Da/oculus-mundi/actions/workflows/deploy.yml/badge.svg" alt="Estado de la actualización horaria"></a>
  <a href="https://github.com/Youssef-Da/oculus-mundi/actions/workflows/secrets-check.yml"><img src="https://github.com/Youssef-Da/oculus-mundi/actions/workflows/secrets-check.yml/badge.svg" alt="Comprobación de secretos"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-0b1520?style=flat-square&logo=typescript&logoColor=86b6c6" alt="TypeScript">
  <img src="https://img.shields.io/badge/MapLibre_GL-0b1520?style=flat-square&logo=maplibre&logoColor=86b6c6" alt="MapLibre GL">
  <img src="https://img.shields.io/badge/Vite-0b1520?style=flat-square&logo=vite&logoColor=86b6c6" alt="Vite">
  <img src="https://img.shields.io/badge/Vitest-0b1520?style=flat-square&logo=vitest&logoColor=86b6c6" alt="Vitest">
  <img src="https://img.shields.io/badge/GitHub_Actions-0b1520?style=flat-square&logo=githubactions&logoColor=86b6c6" alt="GitHub Actions">
  <img src="https://img.shields.io/badge/GitHub_Pages-0b1520?style=flat-square&logo=github&logoColor=86b6c6" alt="GitHub Pages">
</p>

---

**Oculus Mundi** ("el ojo del mundo") reúne en un solo mapa lo que está pasando hoy en las guerras del planeta. Desde lejos se ve la Tierra con cada conflicto marcado. Al pulsar uno, el globo vuela hasta allí, se convierte en un mapa detallado y responde a tres preguntas:

<table>
  <tr>
    <td width="33%" valign="top">
      <h4>🗺️ Quién controla qué</h4>
      El territorio de cada facción, con las zonas disputadas rayadas, la fecha de la última revisión y las fuentes usadas.
    </td>
    <td width="33%" valign="top">
      <h4>🔥 Qué ha pasado</h4>
      Los ataques, combates y masacres de las últimas 48 horas, como puntos que se apagan con el tiempo. Cada uno enlaza a la noticia de origen.
    </td>
    <td width="33%" valign="top">
      <h4>📰 Qué se cuenta</h4>
      Las últimas noticias de cada conflicto, en español e inglés, recogidas de miles de medios de todo el mundo.
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/img/sudan.png" alt="Sudán en Oculus Mundi: territorio del Ejército, de las RSF y del SPLM-N, con eventos y noticias recientes" width="100%">
</p>

<table>
  <tr>
    <td width="68%"><img src="docs/img/ucrania.png" alt="Ucrania: territorio ocupado por Rusia, eventos y noticias"></td>
    <td width="32%"><img src="docs/img/movil.png" alt="Yemen en el móvil: mapa arriba y panel deslizante abajo"></td>
  </tr>
  <tr>
    <td align="center"><sub>Ucrania: territorio ocupado por Rusia y eventos de los últimos dos días</sub></td>
    <td align="center"><sub>En el móvil, el panel se desliza desde abajo</sub></td>
  </tr>
</table>

## Conflictos que vigila

🔴 intensidad alta &nbsp;&nbsp; 🟠 media &nbsp;&nbsp; 🟡 baja

| | Conflicto | Qué muestra el mapa |
|:-:|---|---|
| 🔴 | **Palestina** | La ocupación israelí de Gaza al este de la Línea Amarilla, más de la mitad de la franja, y el territorio que sigue bajo administración palestina |
| 🔴 | **Ucrania y Rusia** | El territorio ocupado por Rusia, Crimea incluida |
| 🔴 | **Guerra de Irán** | Los ataques en Irán, Israel y el Golfo, una guerra sin frente terrestre |
| 🔴 | **Sudán** | El Ejército (SAF), las Fuerzas de Apoyo Rápido (RSF) y el SPLM-N |
| 🔴 | **Sahel central** | Las áreas de dominio del JNIM y del Estado Islámico en Malí, Burkina Faso y Níger |
| 🔴 | **Myanmar** | El Ejército de Arakán y las zonas de la resistencia contra la junta |
| 🔴 | **Norte de Nigeria** | ISWAP, Boko Haram y las bandas armadas del noroeste |
| 🟠 | **Yemen** | Los hutíes y las fuerzas progubernamentales |
| 🟠 | **Este de RD Congo** | El territorio de la alianza AFC/M23 en los Kivus |
| 🟠 | **Somalia** | El área rural dominada por Al Shabab |
| 🟠 | **Haití** | Los barrios y carreteras bajo control de las bandas |
| 🟡 | **Siria** | El Gobierno de Ahmed al-Sharaa, los choques en Suwayda y la ocupación israelí del sur |

## Cómo se mantiene al día

```mermaid
flowchart LR
    G1["GDELT<br/>eventos cada 15 min"] --> A
    G2["GDELT<br/>noticias"] --> A
    P["Web ya publicada<br/>ventana de 48 h"] --> A
    Z["Zonas de control<br/>revisadas a mano"] --> A
    A{{"GitHub Actions<br/>cada hora"}} --> W(["GitHub Pages<br/>la web"])
```

Cada hora, un workflow de GitHub Actions:

1. **Descarga** los ficheros de eventos de [GDELT](https://www.gdeltproject.org/) publicados desde la última actualización. Si GitHub se salta alguna ejecución, recupera el hueco.
2. **Filtra** la violencia armada (códigos CAMEO 18, 19 y 20), asigna cada evento a su conflicto y lo combina con la ventana de 48 horas ya publicada.
3. **Pide las noticias** de cada conflicto, respetando el límite de ritmo de GDELT.
4. **Publica** la web compilada en GitHub Pages.

Si GDELT falla, la web conserva los datos anteriores y lo avisa en la cabecera. Los datos automáticos no se guardan en el repositorio, así que no crece con cada actualización.

> [!NOTE]
> **Sin servidor y sin claves.** Todo usa servicios abiertos y gratuitos, y cada cambio pasa por [gitleaks](https://github.com/gitleaks/gitleaks) para que nunca se cuele un secreto en el repositorio.

## Fuentes de datos

| Dato | Fuente | Frecuencia |
|---|---|---|
| Eventos violentos | [GDELT 2.0 Events](https://www.gdeltproject.org/) | Cada hora, automático |
| Noticias | [GDELT DOC 2.0 API](https://www.gdeltproject.org/) | Cada hora, automático |
| Zonas de control | Revisión manual de las fuentes citadas en cada conflicto | Periódica, con la fecha visible |
| Mapa base | [OpenFreeMap](https://openfreemap.org/) con datos de © [OpenStreetMap](https://www.openstreetmap.org/copyright) | — |

> [!IMPORTANT]
> Las zonas de control son **aproximadas** y se dibujan a escala regional. Los eventos y las noticias se recogen de forma automática y **no están verificados**: GDELT extrae lugares y actores de la prensa, con errores de ubicación y duplicados.

## Próximamente

- [ ] Europa y el Mediterráneo primero: Libia, Irak, Líbano y Cisjordania.
- [ ] Focos de crimen organizado en Europa: bandas en Suecia, Mocro Maffia en Países Bajos y Bélgica, narcotráfico en Marsella y Camorra en Nápoles.
- [ ] Más tipos de eventos, cada uno con su icono: protestas, detenciones y redadas, y amenazas.
- [ ] Países coloreados según la actividad de las últimas 48 horas.
- [ ] Cinta de últimos eventos en directo, con la bandera de cada país.
- [ ] Nombres palestinos de ciudades y pueblos en toda la Palestina histórica.

## Tecnología

```
oculus-mundi/
├── src/                     la web: mapa, lista, panel y estilos
├── scripts/                 descarga y procesado de GDELT
├── public/data/
│   ├── conflicts.json       conflictos: resumen, facciones y fuentes
│   └── zones/*.geojson      zonas de control de cada conflicto
├── tests/                   pruebas, incluida la validación de los datos
└── .github/workflows/       actualización horaria y comprobación de secretos
```

| Pieza | Para qué |
|---|---|
| [MapLibre GL](https://maplibre.org/) | El globo 3D que se convierte en mapa detallado al acercarse |
| [Vite](https://vite.dev/) y TypeScript | La web, sin frameworks |
| Node y [fflate](https://github.com/101arrowz/fflate) | Descargar y descomprimir los ficheros de GDELT |
| [Vitest](https://vitest.dev/) | Las pruebas del procesado de datos y de la interfaz |
| GitHub Actions y Pages | La actualización horaria y la publicación |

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

<details>
<summary><b>Añadir o actualizar un conflicto</b></summary>
<br>

1. Edite su registro en `public/data/conflicts.json`: resumen, facciones con su color, `zonas_actualizadas` y `fuentes_zonas`.
2. Edite `public/data/zones/<id>.geojson`. Cada polígono lleva `faccion` y, si procede, `"estado": "disputada"`.
3. Ejecute `npm test` para validarlo.

</details>

<details>
<summary><b>Publicar una copia propia</b></summary>
<br>

En un repositorio nuevo, GitHub Pages debe usar GitHub Actions como origen **antes** del primer despliegue (Settings → Pages → Source: GitHub Actions), o bien:

```sh
gh api -X POST repos/<usuario>/<repo>/pages -f build_type=workflow
```

Cambie también `PAGES_URL` en `.github/workflows/deploy.yml`.

</details>

---

<p align="center">
  <sub>Hecho por <a href="https://github.com/Youssef-Da">Youssef-Da</a>. Eventos y noticias: <a href="https://www.gdeltproject.org/">GDELT Project</a>. Mapa: <a href="https://openfreemap.org/">OpenFreeMap</a> y © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>.</sub>
</p>
