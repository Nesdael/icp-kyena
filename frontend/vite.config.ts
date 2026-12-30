import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // En desarrollo, lo que empiece por /api va al backend
  server: { proxy: { "/api": "http://127.0.0.1:3000" } },
});
