import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/upload": "http://localhost:5050",
      "/analyze": "http://localhost:5050",
      "/explain": "http://localhost:5050",
      "/simulate-fix": "http://localhost:5050",
    },
  },
});
