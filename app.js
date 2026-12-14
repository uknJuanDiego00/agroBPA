import "dotenv/config";
import express from "express";
import { fileURLToPath } from "node:url";
import { dbConnection } from "./database/config.js";
import { assertConfig } from "./config/env.js";
import authRoutes from "./routes/auth.routes.js";
import fincasRoutes from "./routes/fincas.routes.js";
import usuariosRoutes from "./routes/usuarios.routes.js";
import { montarRutasRecursos } from "./routes/resources.routes.js";
import { notFound, errorHandler } from "./middlewares/manejo-errores.js";

export const app = express();

app.disable("x-powered-by");
if (process.env.TRUST_PROXY === "true") app.set("trust proxy", 1);

app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false }));

// Headers básicos de seguridad
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  if (process.env.NODE_ENV === "production") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
});

app.get("/health", (req, res) => res.json({ ok: true }));

app.use("/api/auth", authRoutes);
app.use("/api/fincas", fincasRoutes);
app.use("/api/usuarios", usuariosRoutes);
montarRutasRecursos(app);

app.use(notFound);
app.use(errorHandler);

export async function startServer() {
  assertConfig();
  await dbConnection();
  const port = Number(process.env.PUERTO || 3000);
  return app.listen(port, () => {
    console.log(`[Server] API AgroBPA escuchando en puerto ${port}`);
  });
}

const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isDirectRun) {
  startServer().catch((err) => {
    console.error("[Server] Error al iniciar:", err.message);
    process.exit(1);
  });
}
