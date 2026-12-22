import { defineConfig } from "vite";
import { pluginDatosWeb } from "./scripts/lib/datos-web.ts";

export default defineConfig({
  base: "/oculus-mundi/",
  plugins: [pluginDatosWeb()],
  build: {
    chunkSizeWarningLimit: 1600,
    // Las banderas se sirven como ficheros aparte: incrustadas, engordarían el código.
    assetsInlineLimit: (fichero) => (fichero.includes("flag-icons") ? false : undefined),
  },
});
