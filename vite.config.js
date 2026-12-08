import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import workspace from "./api/workspace.js";
import files from "./api/files.js";
export default defineConfig(({ mode }) => {
  const values = loadEnv(mode, process.cwd(), "");
  for (const key of ["VITE_SUPABASE_URL", "VITE_SUPABASE_PUBLISHABLE_KEY"])
    if (values[key]) process.env[key] = values[key];
  return {
    plugins: [
      react(),
      {
        name: "pebble-local-api",
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const pathname = new URL(req.url, "http://localhost").pathname;
            if (pathname === "/api/workspace") return workspace(req, res);
            if (pathname === "/api/files") return files(req, res);
            if (pathname.startsWith("/api/")) {
              res.statusCode = 404;
              res.setHeader("Content-Type", "application/json");
              return res.end(JSON.stringify({ error: "Endpoint not found." }));
            }
            next();
          });
        },
      },
    ],
  };
});
