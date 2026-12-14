import mongoose from "mongoose";
import Finca from "../models/fincas.js";
import { registrarAuditoria } from "../services/auditoria.service.js";

export function esObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

export async function fincasAccesiblesUsuario(usuario) {
  const fincas = await Finca.find({
    $or: [
      { _id: { $in: usuario.fincas || [] } },
      { productorId: usuario._id },
      { "usuariosAsignados.usuarioId": usuario._id },
    ],
    estado: true,
  })
    .select("_id")
    .lean();
  return fincas.map((f) => f._id);
}

export async function usuarioTieneAccesoFinca(usuario, fincaId) {
  if (!usuario || !fincaId || !esObjectId(fincaId)) return false;
  const fincaIdStr = String(fincaId);

  const finca = await Finca.findById(fincaId).select("productorId usuariosAsignados estado").lean();
  if (!finca || finca.estado === false) return false;

  const enUsuario = (usuario.fincas || []).some((id) => String(id) === fincaIdStr);
  if (enUsuario) return true;
  if (String(finca.productorId) === String(usuario._id)) return true;
  return (finca.usuariosAsignados || []).some((u) => String(u.usuarioId) === String(usuario._id));
}

export function validarAccesoFinca({ source = "params", field = "fincaId", required = true } = {}) {
  return async (req, res, next) => {
    try {
      const container = req[source] || {};
      const fincaId = container[field] ?? req.params[field] ?? req.body[field] ?? req.query[field];
      if (!fincaId) {
        if (!required) return next();
        return res.status(400).json({ msg: `El campo ${field} es obligatorio` });
      }
      if (!esObjectId(fincaId)) {
        return res.status(400).json({ msg: "Identificador de finca inválido" });
      }

      const permitido = await usuarioTieneAccesoFinca(req.usuario, fincaId);
      if (!permitido) {
        await registrarAuditoria(req, {
          accion: "ACCESO_DENEGADO_FINCA",
          fincaId,
          recurso: req.originalUrl,
          detalles: { field, source },
        });
        return res.status(403).json({ msg: "No tiene acceso a la finca solicitada" });
      }

      req.fincaId = String(fincaId);
      return next();
    } catch (error) {
      return next(error);
    }
  };
}
