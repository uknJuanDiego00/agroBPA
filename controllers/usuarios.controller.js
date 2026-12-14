import Usuario from "../models/usuarios.js";
import { registrarAuditoria } from "../services/auditoria.service.js";
import { parseVersion, updateWithOptimisticConcurrency } from "../helpers/concurrencia.js";
import { AppError } from "../helpers/http.js";

export async function actualizarPerfil(req, res) {
  const { hasV, v } = parseVersion(req.body);
  if (!hasV) throw new AppError(400, "Debe enviar __v para control de concurrencia");
  const allowed = ["nombre", "email"];
  const data = {};
  for (const c of allowed) if (req.body[c] !== undefined) data[c] = req.body[c];
  // Nunca permitir rol, fincas, estado, password, tokensRevocados por esta ruta
  if (Object.keys(data).length === 0) throw new AppError(400, "No hay campos válidos para actualizar");

  if (data.email) {
    const existente = await Usuario.findOne({ email: String(data.email).toLowerCase().trim(), _id: { $ne: req.usuario._id } }).lean();
    if (existente) return res.status(409).json({ msg: "Ya existe un usuario registrado con ese correo electrónico" });
  }

  const usuario = await updateWithOptimisticConcurrency(Usuario, req.usuario._id, data, v);
  await registrarAuditoria(req, { accion: "MODIFICACION_RECURSO", recurso: req.originalUrl, detalles: { tipo: "Usuario", self: true } });
  return res.json({ usuario: usuario.toJSON() });
}
