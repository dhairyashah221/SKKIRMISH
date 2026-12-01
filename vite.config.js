import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// base "./" makes the build work from any path (GitHub Pages project sites, Vercel, custom domains).
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: { rollupOptions: { output: { manualChunks: { phaser: ["phaser"] } } }, chunkSizeWarningLimit: 1500 }
});
