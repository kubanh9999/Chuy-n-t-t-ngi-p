import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({mode}) => {
  const remote = loadEnv(mode, process.cwd(), "EDUSPACE_API_URL").EDUSPACE_API_URL?.trim();
  const target = new URL(remote || "http://127.0.0.1:8000");
  if (remote && (target.protocol !== "https:" || target.username || target.password ||
      target.pathname !== "/" || target.search || target.hash)) {
    throw new Error("EDUSPACE_API_URL phải là địa chỉ HTTPS gốc, không kèm /api/.");
  }
  return {
    server: {
      ...(remote ? {host:"localhost", port:5173, strictPort:true} : {}),
      proxy: {
        "/api/": {
          target: target.origin,
          changeOrigin: Boolean(remote),
          secure: true,
          configure(proxy) {
            if (!remote) return;
            proxy.on("proxyReq", (request, incoming) => {
              // Do not forward unrelated cookies from other localhost applications.
              const cookies = (incoming.headers.cookie || "").split(";")
                .map(c=>c.trim()).filter(c=>/^edu_team_(session|csrf)=/.test(c));
              request.removeHeader("cookie");
              if (cookies.length) request.setHeader("cookie",cookies.join("; "));
            });
          },
        },
      },
    },
    plugins: [react(), tailwindcss()],
  };
});
