# Fichas de país

Datos de las fichas que se abren al pulsar el nombre de un país de Europa (Rusia incluida), el Mediterráneo, Irak u Oriente Medio.

| Fichero | Qué contiene |
|---|---|
| `lista.json` | Países con ficha: ISO alfa-2 y alfa-3, nombre y, si hace falta, los códigos de Natural Earth que forman su territorio |
| `regiones.json` | Regiones ocupadas, independientes de facto, disputadas, independentistas o autónomas de cada país, con fuentes y cómo dibujarlas (`geometria`) |
| `gobiernos-*.json` | Jefes de Estado y de Gobierno y ministros importantes, con su artículo de Wikipedia para la foto |
| `geo.json` | Generado por `../zonas/paises.py`: encuadres y puntos para los nombres |

Para actualizar:

```sh
cd ../zonas && .venv/bin/python paises.py    # geometría: public/data/paises/*.geojson y paises-contorno.geojson
cd ../paises && python3 construir.py          # public/data/paises.json, con las fotos de Wikipedia
cd ../.. && npm test
```

Los gobiernos cambian: tras unas elecciones o una remodelación, edite `gobiernos-*.json` (y la fecha `actualizado`) y vuelva a ejecutar `construir.py`.
