import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  // read PORT from .env so the proxy follows the backend if you change its port
  const env = loadEnv(mode, process.cwd(), "");
  const apiPort = env.PORT || 4000;

  return {
    plugins: [react()],
    server: {
      // forward /api calls to the Express backend while developing
      proxy: {
        "/api": `http://localhost:${apiPort}`,
      },
    },
  };
});
