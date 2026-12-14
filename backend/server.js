import "dotenv/config";
import express from "express";
import cors from "cors";
import { fileURLToPath } from "node:url";
import { conectarDB } from "./database/baseAgroBPA.js";
import { assertConfig, config } from "./config/env.js";

// Registrar modelos e índices
import "./models/usuarios.js";
import "./models/fincas.js";
import "./models/lotes.js";
import "./models/cultivos.js";
import "./models/ciclos_cultivo.js";
import "./models/semilleros.js";
import "./models/alertas.js";
import "./models/auditoria.js";

import authRoutes from "./routes/auth.js";
import fincasRoutes from "./routes/fincas.js";
import lotesRoutes from "./routes/lotes.js";
import cultivosRoutes from "./routes/cultivos.js";
import ciclosRoutes from "./routes/ciclos_cultivo.js";
import alertasRoutes from "./routes/alertas.js";
import semillerosRoutes from "./routes/semilleros.js";
import { notFound, errorHandler } from "./middlewares/manejo-errores.js";

export const app = express();

app.disable("x-powered-by");
if (process.env.TRUST_PROXY === "true") app.set("trust proxy", 1);

app.use(cors());
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false }));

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
app.get("/api/health", (req, res) =>
  res.json({
    ok: true,
    servicio: "agroBPA-backend",
    estado: "activo",
    timestamp: new Date().toISOString(),
  })
);

app.use("/api/auth", authRoutes);
app.use("/api/fincas", fincasRoutes);
app.use("/api/lotes", lotesRoutes);
app.use("/api/cultivos", cultivosRoutes);
app.use("/api/ciclos-cultivo", ciclosRoutes);
app.use("/api/alertas", alertasRoutes);
app.use("/api/semilleros", semillerosRoutes);

app.use(notFound);
app.use(errorHandler);

export async function startServer() {
  assertConfig();
  await conectarDB();
  return app.listen(config.port, () => {
    console.log(`[Server] API AgroBPA escuchando en puerto ${config.port}`);
  });
}

const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isDirectRun) {
  startServer().catch((err) => {
    console.error("[Server] Error al iniciar:", err.message);
    process.exit(1);
  });
}

export default app;
