import { defineConfig } from "vite";

export default defineConfig({
  base: "/oculus-mundi/",
  build: {
    chunkSizeWarningLimit: 1600,
    // Las banderas se sirven como ficheros aparte: incrustadas, engordarían el código.
    assetsInlineLimit: (fichero) => (fichero.includes("flag-icons") ? false : undefined),
  },
});
