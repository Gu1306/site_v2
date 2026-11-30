import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    proxy: { '/api/fortalecimento': 'http://localhost:3000', '/api/ice-mind': 'http://localhost:3000' },
  },
  build: {
    rollupOptions: {
      input: {
        site: path.resolve(__dirname, "index.html"),
        home: path.resolve(__dirname, "jornada-home.html"),
      },
    },
  },
  preview: {
    host: "::",
    port: 4173,
    allowedHosts: [".loca.lt"],
  },
  plugins: [
    react(),
    mode === 'development' &&
    componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  publicDir: "public",
}));
