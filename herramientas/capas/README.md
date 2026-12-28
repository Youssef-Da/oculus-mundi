# Generación de las capas geopolíticas

Los datos fijos del botón «Capas» están en `public/data/capas/`. Los que cambian solos (sanciones, tránsitos, aviones y avisos aéreos) los escribe `scripts/lib/capas.ts` en cada actualización.

| Fichero | Cómo se hace | Cuándo rehacerlo |
|---|---|---|
| `cables.geojson` | `cables.py`: trazados de OpenStreetMap (Overpass) y los 16 cables de `estrategicos.json` que le faltan, unidos por sus puntos de amarre y marcados como `esquema`. Los retirados van en `RETIRADOS` | Al entrar en servicio un cable importante |
| `disputas.geojson` | `disputas.py`: las regiones de las fichas de país que elige `disputas.json`, más las disputas marítimas escritas en ese fichero | Después de `herramientas/paises/construir.py`: una prueba avisa si se queda atrás |
| `recursos.json` | `recursos.py`: USGS, Our World in Data y Banco Mundial | Una vez al año; el USGS publica a principios de año |
| `estrechos.json` | A mano, con la tabla de la EIA | Cada trimestre |
| `incidentes.json` | A mano, con fecha, atribución y fuentes | Cuando haya un incidente nuevo o cambie un caso judicial |

Solo hace falta Python 3, sin dependencias, desde la raíz del repositorio:

```sh
python3 herramientas/capas/cables.py
python3 herramientas/capas/disputas.py
python3 herramientas/capas/recursos.py
npm test
```

La geometría de TeleGeography (submarinecablemap.com) es de pago: no se copia aquí.
