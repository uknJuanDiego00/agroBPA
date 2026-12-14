import Auditoria from "../models/auditoria.js";

export async function registrarAuditoria(req, datos = {}) {
  const usuario = req?.usuario;
  const session = datos.session || null;
  return Auditoria.registrarEvento(
    {
      usuarioId: datos.usuarioId ?? usuario?.id ?? usuario?._id ?? null,
      email: datos.email ?? usuario?.email ?? null,
      fincaId: datos.fincaId ?? req?.fincaId ?? null,
      accion: datos.accion,
      recurso: datos.recurso ?? req?.originalUrl ?? "sistema",
      metodo: datos.metodo ?? req?.method ?? "SYSTEM",
      ip: req?.ip,
      userAgent: req?.headers?.["user-agent"],
      detalles: datos.detalles ?? {},
      fecha: new Date(),
    },
    session
  );
}
