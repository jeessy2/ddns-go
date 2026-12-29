import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  base: "./",
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/loginFunc": "http://127.0.0.1:9876",
      "/save": "http://127.0.0.1:9876",
      "/setLang": "http://127.0.0.1:9876",
      "/logs": "http://127.0.0.1:9876",
      "/clearLog": "http://127.0.0.1:9876",
      "/webhookTest": "http://127.0.0.1:9876",
      "/checkUpdate": "http://127.0.0.1:9876",
      "/update": "http://127.0.0.1:9876",
      "/logout": "http://127.0.0.1:9876",
    },
  },
  build: {
    outDir: path.resolve(__dirname, "../static"),
    emptyOutDir: false,
    cssCodeSplit: false,
    sourcemap: false,
    rollupOptions: {
      input: path.resolve(__dirname, "src/main.tsx"),
      output: {
        format: "es",
        inlineDynamicImports: true,
        entryFileNames: "app.js",
        assetFileNames: (assetInfo) => {
          if (assetInfo.names?.some((n) => n.endsWith(".css")) || assetInfo.name?.endsWith(".css")) {
            return "app.css";
          }
          return "assets/[name][extname]";
        },
      },
    },
  },
});
