import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";
import type { Conflicto, Pais, PaisIndice, Zonas } from "../../src/types";

/** Coordenadas con `dec` decimales (3 son unos 100 m, de sobra para saber en qué país cae un clic). */
function redondear(x: unknown, dec: number): unknown {
  if (typeof x === "number") return Number(x.toFixed(dec));
  return Array.isArray(x) ? x.map((y) => redondear(y, dec)) : x;
}

/**
 * Ficheros que la web descarga, derivados de los datos editoriales de public/data. Los originales no se tocan: se editan,
 * se validan y se publican igual. Aquí solo se reparten para que abrir el radar no obligue a bajarlo todo:
 *  - conflictos.json: conflicts.json sin los términos de búsqueda de noticias, que solo usa el script de actualización.
 *  - paises-indice.json: lo justo para el buscador y para saber qué países tienen ficha.
 *  - fichas/<iso>.json: cada ficha de país, que se pide al abrirla.
 *  - zonas.json: las zonas de todos los conflictos en una sola petición, por id.
 *  - paises-toque.geojson: contornos invisibles para pulsar en un país, con menos decimales.
 */
export function datosWeb(dataDir: string): Map<string, string> {
  const leer = <T>(ruta: string) => JSON.parse(readFileSync(join(dataDir, ruta), "utf8")) as T;
  const out = new Map<string, string>();
  const poner = (ruta: string, datos: unknown) => out.set(ruta, JSON.stringify(datos));

  const conflictos = leer<Conflicto[]>("conflicts.json");
  poner("conflictos.json", conflictos.map(({ terminos: _, ...c }) => c));
  poner("zonas.json", Object.fromEntries(conflictos.map((c) => [c.id, leer<Zonas>(`zones/${c.id}.geojson`)])));

  const paises = leer<Pais[]>("paises.json");
  poner(
    "paises-indice.json",
    paises.map((p): PaisIndice => ({ iso: p.iso, nombre: p.nombre, regiones: p.regiones.map((r) => ({ nombre: r.nombre })) })),
  );
  for (const p of paises) poner(`fichas/${p.iso}.json`, p);

  const contorno = leer<{ features: { geometry: { coordinates: unknown } }[] }>("paises-contorno.geojson");
  poner("paises-toque.geojson", {
    ...contorno,
    features: contorno.features.map((f) => ({ ...f, geometry: { ...f.geometry, coordinates: redondear(f.geometry.coordinates, 3) } })),
  });
  return out;
}

/** Publica esos ficheros en data/ al compilar y los sirve al vuelo en desarrollo. */
export function pluginDatosWeb(dataDir = "public/data"): Plugin {
  return {
    name: "datos-web",
    generateBundle() {
      for (const [ruta, source] of datosWeb(dataDir)) this.emitFile({ type: "asset", fileName: `data/${ruta}`, source });
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const ruta = req.url?.split("?")[0].match(/\/data\/(.+)$/)?.[1];
        const cuerpo = ruta && /^(conflictos\.json|zonas\.json|paises-indice\.json|paises-toque\.geojson|fichas\/)/.test(ruta) ? datosWeb(dataDir).get(ruta) : undefined;
        if (cuerpo === undefined) return next();
        res.setHeader("content-type", "application/json; charset=utf-8");
        res.end(cuerpo);
      });
    },
  };
}
