import type { Map as MapaML } from "maplibre-gl";
import type { Categoria } from "./types";
import { dibujarIcono } from "./ui/iconos";

// Banderas SVG de flag-icons (MIT), publicadas por Vite junto a la web: ninguna petición a terceros.
const URLS = import.meta.glob("../node_modules/flag-icons/flags/4x3/*.svg", { query: "?url", import: "default", eager: true }) as Record<
  string,
  string
>;

const banderas = new Map<string, HTMLImageElement>();

export function urlBandera(pais: string): string | null {
  return URLS[`../node_modules/flag-icons/flags/4x3/${pais}.svg`] ?? null;
}

/** Carga (una vez) las banderas de los países indicados. */
export async function cargarBanderas(paises: Iterable<string>): Promise<void> {
  await Promise.all(
    [...new Set(paises)]
      .filter((p) => !banderas.has(p))
      .map(async (p) => {
        const url = urlBandera(p);
        if (!url) return;
        const img = new Image(48, 36);
        img.src = url;
        try {
          await img.decode();
          banderas.set(p, img);
        } catch {
          /* sin bandera: el marcador sale solo con el icono */
        }
      }),
  );
}

export const idMarcador = (pais: string | null, cat: Categoria) => `m-${pais ?? "xx"}-${cat}`;

const ANCHO = 30;
const ALTO = 44;
const ESCALA = 2;

/** Dibuja el marcador: bandera arriba, icono de la categoría debajo. */
function marcador(pais: string | null, cat: Categoria): ImageData {
  const c = document.createElement("canvas");
  c.width = ANCHO * ESCALA;
  c.height = ALTO * ESCALA;
  const ctx = c.getContext("2d")!;
  ctx.scale(ESCALA, ESCALA);
  const bandera = pais ? banderas.get(pais) : undefined;
  if (bandera) {
    const [x, y, w, h] = [3, 1, 24, 18];
    ctx.fillStyle = "#0a0a0a";
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.drawImage(bandera, x, y, w, h);
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1);
  }
  dibujarIcono(ctx, cat, 4, 20, 22);
  return ctx.getImageData(0, 0, c.width, c.height);
}

/** Genera los marcadores bajo demanda, cuando una capa pide uno que aún no existe. */
export function activarMarcadores(map: MapaML): void {
  map.setMissingStyleImageResolver(async (id) => {
    const m = /^m-([a-z]{2}|xx)-(\w+)$/.exec(id);
    if (!m) return;
    const pais = m[1] === "xx" ? null : m[1];
    if (pais) await cargarBanderas([pais]);
    if (!map.hasImage(id)) map.addImage(id, marcador(pais, m[2] as Categoria), { pixelRatio: ESCALA });
  });
}
