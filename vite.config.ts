import { shopeeLive } from "./server/shopee-live.ts";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => ({
  plugins: [shopeeLive(loadEnv(mode, process.cwd(), "SHOPEE_")), react(), tailwindcss()],
  build: {rollupOptions:{input:{app:"index.html",review:"review.html"}}},
  server: {
    proxy: {
      "/api/tiktok": {
        target: loadEnv(mode, process.cwd(), "VITE_TIKTOK_").VITE_TIKTOK_SOCKET_URL || "http://localhost:3001",
        changeOrigin: true,
        secure: false,
      },
      "/api": {
        target: "https://partner.shopeemobile.com",
        changeOrigin: true,
        secure: true,
      },
    },
  },
}));
