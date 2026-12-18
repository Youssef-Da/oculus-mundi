# Fichas de país

Datos de las fichas que se abren al pulsar el nombre de un país con ficha: Europa (Rusia incluida), el Mediterráneo, Oriente Medio, el Cáucaso, Asia central, los países en guerra de África y Asia, América del Norte y el Caribe (91 en total).

| Fichero | Qué contiene |
|---|---|
| `lista.json` | Países con ficha: ISO alfa-2 y alfa-3, nombre y, si hace falta, los códigos de Natural Earth que forman su territorio. `"recortar": false` dibuja el país entero; sin él, se recorta a Europa y Oriente Medio para dejar fuera ultramar |
| `regiones*.json` | Regiones ocupadas, independientes de facto, disputadas, independentistas o autónomas de cada país, con fuentes y cómo dibujarlas (`geometria`) |
| `gobiernos-*.json` | Jefes de Estado y de Gobierno y ministros importantes, con su artículo de Wikipedia para la foto |
| `geo.json` | Generado por `../zonas/paises.py`: encuadres y puntos para los nombres |

Para actualizar:

```sh
cd ../zonas && .venv/bin/python paises.py    # geometría: public/data/paises/*.geojson y paises-contorno.geojson
cd ../paises && python3 construir.py          # public/data/paises.json, con las fotos de Wikipedia
cd ../.. && npm test
```

Tipos de región: `ocupada`, `ocupa`, `de-facto`, `grupos-armados` y `controlada` (territorio en disputa que el país controla y administra, como el Sáhara Occidental para Marruecos; estos cinco se restan del territorio del Gobierno), `disputada`, `independentista`, `autonoma` y `crimen-organizado` (zonas dominadas por cárteles o mafias donde el Estado sigue presente; no se resta). La sintaxis de `geometria` está al principio de `../zonas/paises.py` (admite límites de geoBoundaries, zonas de conflicto, Natural Earth, polígonos de OpenStreetMap y círculos). En los países de más de 3 millones de km² se simplifica más el trazado y se quitan los islotes y huecos de menos de 300 km².

Los gobiernos cambian: tras unas elecciones o una remodelación, edite `gobiernos-*.json` (y la fecha `actualizado`) y vuelva a ejecutar `construir.py`.

## Comprobación semanal contra Wikidata

El workflow `Comprobar gobiernos` (`.github/workflows/comprobar-gobiernos.yml`) se ejecuta cada lunes. También se puede lanzar a mano desde la pestaña Actions. Ejecuta `scripts/comprobar-gobiernos.ts`, que compara las fichas con Wikidata. Busca dos cosas:

- jefes de Estado (P35) y de Gobierno (P6) vigentes en Wikidata que no aparecen en la ficha;
- personas de la ficha, líderes o ministros, que Wikidata da por fallecidas.

Si hay avisos, abre un issue «Gobiernos: posibles cambios detectados» o lo actualiza si ya existe. Cuando los avisos desaparecen, lo cierra. Nunca cambia datos: Wikidata también se equivoca o va con retraso, así que cada aviso se revisa a mano.

Si Wikidata da para un cargo a alguien que empezó antes que el titular de la ficha, se entiende que es Wikidata la que no está al día. Ese caso no genera aviso; solo aparece en un apartado plegado del informe. Los falsos positivos fijos se silencian en `comprobacion-ignorar.json`, con el QID y el motivo.

Para probarlo en local, desde la raíz del repositorio:

```sh
npx tsx scripts/comprobar-gobiernos.ts
```
