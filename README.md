# Oculus Mundi

Mapa mundial de los conflictos armados activos. Un globo terráqueo que, al acercarse a cada conflicto, muestra quién controla qué zona, los eventos violentos de las últimas 48 horas y las noticias más recientes.

**Web:** https://youssef-da.github.io/oculus-mundi/

## De dónde salen los datos

| Dato | Fuente | Frecuencia |
|---|---|---|
| Eventos violentos (puntos del mapa) | [GDELT 2.0 Events](https://www.gdeltproject.org/), códigos CAMEO 18, 19 y 20 | Cada hora, automático |
| Noticias por conflicto | [GDELT DOC 2.0 API](https://www.gdeltproject.org/), en español e inglés | Cada hora, automático |
| Zonas de control | Revisión manual a partir de las fuentes citadas en cada conflicto | Periódica, con la fecha visible |
| Mapa base | [OpenFreeMap](https://openfreemap.org/) con datos de © [OpenStreetMap](https://www.openstreetmap.org/copyright) | — |

Las zonas de control son **aproximadas** (a escala regional) y llevan la fecha de su última revisión. Los eventos y noticias se recogen de forma automática y **no están verificados**: GDELT extrae lugares y actores de noticias de prensa, con errores de geolocalización y duplicados.

## Cómo funciona

Es una web estática (Vite, TypeScript y MapLibre GL) publicada en GitHub Pages. Cada hora, un workflow de GitHub Actions:

1. descarga los ficheros de eventos de GDELT publicados desde la última actualización;
2. los combina con los ya publicados, manteniendo una ventana de 48 h;
3. pide las noticias de cada conflicto;
4. compila la web y la publica.

Los datos automáticos no se guardan en el repositorio; solo se versionan el código y los datos editoriales (`public/data/conflicts.json` y `public/data/zones/`). No hace falta ninguna clave ni secreto.

## Uso en local

```sh
npm ci
npm run update-data   # descarga eventos y noticias en public/data/live
npm run dev
```

`npm test` ejecuta las pruebas, incluida la validación de los datos editoriales.

## Publicar una copia propia

En un repositorio nuevo, GitHub Pages debe usar GitHub Actions como origen **antes** del primer despliegue (Settings → Pages → Source: GitHub Actions), o bien:

```sh
gh api -X POST repos/<usuario>/<repo>/pages -f build_type=workflow
```

Cambie también `PAGES_URL` en `.github/workflows/deploy.yml`.

## Añadir o actualizar un conflicto

1. Edite su registro en `public/data/conflicts.json`: resumen, facciones, `zonas_actualizadas` y `fuentes_zonas`.
2. Edite `public/data/zones/<id>.geojson`. Cada polígono lleva `faccion` y, si procede, `"estado": "disputada"`.
3. Ejecute `npm test` para validarlo.

## Licencia

Código bajo licencia MIT. Los datos conservan la licencia de su fuente.
