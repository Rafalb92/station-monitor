import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import ui from "@nuxt/ui/vite";

const API_TARGET = "http://localhost:3000";

export default defineConfig({
  plugins: [
    vue(),
    ui({
      ui: {
        colors: {
          primary: "amber",
          neutral: "zinc",
        },
      },
    }),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    port: 5173,
    // Pre-transform entry and pages on startup so the first visit in dev is not slow.
    warmup: {
      clientFiles: ["./src/main.ts", "./src/App.vue", "./src/pages/*.vue"],
    },
    // In development the browser talks only to Vite, which forwards API and socket traffic.
    proxy: {
      "/api": API_TARGET,
      "/socket.io": { target: API_TARGET, ws: true },
    },
  },
});
