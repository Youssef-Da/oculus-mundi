import { defineConfig } from "vite";

export default defineConfig({
  base: "/oculus-mundi/",
  build: { chunkSizeWarningLimit: 1600 },
});
