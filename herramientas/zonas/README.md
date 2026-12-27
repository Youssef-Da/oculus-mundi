# Generación de las zonas de control

Estos scripts construyen `public/data/zones/*.geojson` con geometría real en lugar de polígonos dibujados a mano. El reparto entre bandos (qué distrito es de quién) es una decisión editorial que está escrita en cada script, junto a la fuente que la respalda en `conflicts.json`.

| Script | Zonas | Geometría |
|---|---|---|
| `sahara.py` | Sáhara Occidental | El muro marroquí de OpenStreetMap parte el territorio (Natural Earth, al sur del paralelo 27º40' N) |
| `palestina.py` | Palestina | Zonas A, B y C de Oslo del Ministerio de Planificación palestino, el muro de separación de OCHA (la zona de costura es lo que queda al oeste), los campos vaciados de OpenStreetMap y la Línea Amarilla de Gaza de OpenStreetMap; y lo ocupado en cada gobernación (`detalle/palestina.json`, textos en `textos/palestina.json`) |
| `paises.py` | Fichas de país | Regiones de `../paises/regiones.json` con geoBoundaries, Natural Earth y las zonas de los conflictos; después, `python3 ../paises/construir.py` |
| `ucrania.py` | Ucrania | Último mapa de DeepState: Crimea, Donbás de 2014, lo ocupado desde 2022, zona gris y lo que ha cambiado en 30 días (avance ruso y territorio recuperado, comparando con el mapa de entonces). Escribe también el porcentaje ocupado de cada óblast y los últimos partes del frente traducidos (`public/data/detalle/ucrania.json`, con los textos fijos de `textos/ucrania.json`) la nota y fecha de las zonas en `conflicts.json`, y `public/data/frente/ucrania.json` (distancia de cada ciudad al frente, direcciones de ataque y ritmo). Solo necesita `fijos/ucrania-base.geojson` (de `ucrania_base.py`) y `fijos/ucrania-ciudades.json` (coordenadas de GeoNames); con `--descargar` baja los mapas. La publicación lo ejecuta en cada actualización |
| `ucrania_historia.py` | Ucrania | El frente el día 1 de cada mes desde mayo de 2022 (`public/data/frente/ucrania-historia.json`), con los hitos de `textos/ucrania-hitos.json`. `ucrania.py` lo ejecuta y solo baja los meses que faltan; `--todo` lo rehace entero |
| `deepstate.py` | Ucrania | Descarga y clasificación de los mapas de DeepState; lo usan los dos anteriores |
| `libano.py`, `siria.py`, `libia.py`, `irak.py` | Líbano, Siria, Libia, Irak | geoBoundaries, el Golán y la zona de la UNDOF de Natural Earth, y franjas a distancia de la frontera |
| `yemen.py` | Yemen | Distritos de geoBoundaries |
| `sudan.py`, `rdcongo.py`, `somalia.py`, `nigeria.py`, `sahel.py`, `myanmar.py` | Sudán, RD Congo, Somalia, Nigeria, Sahel, Myanmar | Provincias, distritos y municipios de geoBoundaries |
| `etiopia.py`, `sursudan.py`, `mozambique.py`, `camerun.py`, `centroafrica.py` | Etiopía, Sudán del Sur, Cabo Delgado, Camerún, República Centroafricana | Regiones, zonas y distritos de geoBoundaries |
| `europa.py` | Tensiones de Europa: Transnistria, Abjasia y Osetia del Sur, norte de Kosovo (la guerra híbrida rusa va sin zonas) | geoBoundaries (Moldavia, Kosovo), áreas en disputa de Natural Earth (Georgia) y círculos para bases e incidentes |
| `fronteras.py` | Fronteras de los países de lejos (`public/data/fronteras.geojson`) | Fronteras terrestres de Natural Earth; las disputadas, indefinidas y líneas de control, a trazos |
| `crimen.py` | Crimen organizado (Europa, Oriente Medio y América) | Un fichero por foco en `crimen/<id>.json` (grupos y, por zona, grupo, estado, cifra, texto y fuentes). Barrios y municipios de OpenStreetMap (Nominatim) círculos para los barrios que solo son un punto, o estados y municipios de geoBoundaries (`ADM1: MEX/Sinaloa`, para focos de todo un país como México, con `max_km2`); `probar_osm.py` prueba las búsquedas antes. Escribe la zona, la sección «zona por zona» (`detalle/<id>.json`) y el resumen, grupos, nota y fuentes en `conflicts.json` |

## Uso

Hace falta Python 3 con las dependencias de `requirements.txt`. Desde esta carpeta:

```sh
uv venv && uv pip install -r requirements.txt   # o: python -m venv .venv && pip install -r requirements.txt
.venv/bin/python descargar.py                    # descarga las fuentes en z/ (ignorada por git)
.venv/bin/python palestina.py                    # regenera una zona; cada script dice superficies y vértices
cd ../.. && npm test                             # valida las zonas
```

Para actualizar una fuente que cambia (la Línea Amarilla), borre su fichero en `z/` (`z/yl.json`) y vuelva a ejecutar `descargar.py`. El frente de Ucrania se actualiza solo en cada publicación; en local, `.venv/bin/python ucrania.py --descargar`. `ajustar.py <conflicto> <ISO> <ADM1|ADM2>` dice qué unidades administrativas cubre cada zona de un fichero, útil para pasar una zona dibujada a mano a límites reales.

Recuerde actualizar `zonas_actualizadas`, `nota_zonas` y `fuentes_zonas` del conflicto en `conflicts.json`. Si varias personas o agentes trabajan a la vez, cada uno puede dejar sus cambios en `propuestas/<id>.json` (las claves que cambian, o la entrada completa de un conflicto nuevo) y `integrar.py` los pasa a `conflicts.json`. Los términos de búsqueda de noticias en otros idiomas se añaden con `../noticias/idiomas.py`.

## Licencias de los datos

geoBoundaries (CC BY 4.0), OpenStreetMap (ODbL, © colaboradores de OpenStreetMap), Natural Earth (dominio público), zonas de Oslo (Ministerio de Planificación palestino vía HDX de OCHA), muro de separación (OCHA, en HDX) y DeepState (citado en la web con la fecha del mapa).

En el fichero de Oslo, el registro con `OBJECTID` 2 está etiquetado «A» pero es la zona B; `palestina.py` lo corrige.
