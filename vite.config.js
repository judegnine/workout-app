import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Copy sw.js and index.html from public/ to build root
  publicDir: "public",
  build: {
    outDir: "dist",
    sourcemap: false,
  },
});
