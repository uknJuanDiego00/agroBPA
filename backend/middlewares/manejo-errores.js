import mongoose from "mongoose";
import { registrarAuditoria } from "../services/auditoria.service.js";

export function notFound(req, res) {
  res.status(404).json({ msg: "Ruta no encontrada" });
}

export function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  if (err?.name === "ValidationError") {
    const errores = Object.values(err.errors || {}).map((e) => ({ campo: e.path, mensaje: e.message }));
    return res.status(400).json({ msg: "Error de validación", errores });
  }

  if (err?.code === 11000) {
    const campo = Object.keys(err.keyPattern || {})[0] || "campo";
    return res.status(409).json({ msg: `Ya existe un registro con el mismo ${campo}` });
  }

  if (err?.code === 121) {
    return res.status(400).json({ msg: "El documento incumple la validación de esquema en MongoDB" });
  }

  if (err?.code === 112 || err?.errorLabels?.includes?.("TransientTransactionError")) {
    return res.status(409).json({
      msg: "Conflicto de concurrencia en transacción. Verifique el estado actual e intente nuevamente.",
    });
  }

  if (err instanceof mongoose.Error.VersionError) {
    registrarAuditoria(req, {
      accion: "CONFLICTO_CONCURRENCIA",
      recurso: req.originalUrl,
      detalles: { mensaje: err.message },
    });
    return res.status(409).json({
      msg: "Conflicto de concurrencia: el documento fue modificado por otro usuario. Consulte la versión actual e intente nuevamente.",
    });
  }

  const status = err.status || err.statusCode || 500;
  const isProd = process.env.NODE_ENV === "production";
  const message = status >= 500 && isProd ? "Error interno del servidor" : (err.message || "Error interno del servidor");
  if (status >= 500) console.error("[Error]", err);
  const payload = { msg: message };
  if (err.details && !isProd) payload.detalles = err.details;
  return res.status(status).json(payload);
}
