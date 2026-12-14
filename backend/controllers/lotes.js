import mongoose from "mongoose";
import Lote from "../models/lotes.js";
import { fincasAccesiblesUsuario, usuarioTieneAccesoFinca } from "../middlewares/validar-finca.js";
import { registrarAuditoria } from "../services/auditoria.service.js";
import { parseVersion, updateWithOptimisticConcurrency } from "../helpers/concurrencia.js";
import { AppError } from "../helpers/http.js";

const CAMPOS_CREATE = ["fincaId", "codigo", "nombre", "areaM2", "tipoSuelo", "cultivoActualId", "estado"];
const CAMPOS_UPDATE = ["codigo", "nombre", "areaM2", "tipoSuelo", "cultivoActualId", "estado"];

export async function crearLote(req, res) {
  const data = {};
  for (const c of CAMPOS_CREATE) if (req.body[c] !== undefined) data[c] = req.body[c];

  const permitido = await usuarioTieneAccesoFinca(req.usuario, data.fincaId);
  if (!permitido) {
    await registrarAuditoria(req, { accion: "ACCESO_DENEGADO_FINCA", fincaId: data.fincaId, recurso: req.originalUrl });
    return res.status(403).json({ msg: "No tiene acceso a la finca solicitada" });
  }

  const lote = await Lote.create(data);
  await registrarAuditoria(req, {
    accion: "CREACION_RECURSO",
    fincaId: lote.fincaId,
    recurso: req.originalUrl,
    detalles: { tipo: "Lote", id: lote._id },
  });
  return res.status(201).json({ lote });
}

export async function listarLotes(req, res) {
  const filter = {};
  if (req.query.fincaId) {
    const permitido = await usuarioTieneAccesoFinca(req.usuario, req.query.fincaId);
    if (!permitido) {
      await registrarAuditoria(req, { accion: "ACCESO_DENEGADO_FINCA", fincaId: req.query.fincaId, recurso: req.originalUrl });
      return res.status(403).json({ msg: "No tiene acceso a la finca solicitada" });
    }
    filter.fincaId = req.query.fincaId;
  } else {
    filter.fincaId = { $in: await fincasAccesiblesUsuario(req.usuario) };
  }
  const items = await Lote.find(filter).sort({ createdAt: -1 });
  return res.json({ items });
}

export async function obtenerLote(req, res) {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ msg: "Identificador inválido" });
  const lote = await Lote.findById(id);
  if (!lote) return res.status(404).json({ msg: "Lote no encontrado" });
  const permitido = await usuarioTieneAccesoFinca(req.usuario, lote.fincaId);
  if (!permitido) return res.status(403).json({ msg: "No tiene acceso a la finca solicitada" });
  return res.json({ lote });
}

export async function actualizarLote(req, res) {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ msg: "Identificador inválido" });
  const actual = await Lote.findById(id);
  if (!actual) return res.status(404).json({ msg: "Lote no encontrado" });
  const permitido = await usuarioTieneAccesoFinca(req.usuario, actual.fincaId);
  if (!permitido) return res.status(403).json({ msg: "No tiene acceso a la finca solicitada" });

  const { hasV, v } = parseVersion(req.body);
  if (!hasV) throw new AppError(400, "Debe enviar __v para control de concurrencia");
  const data = {};
  for (const c of CAMPOS_UPDATE) if (req.body[c] !== undefined) data[c] = req.body[c];
  const lote = await updateWithOptimisticConcurrency(Lote, id, data, v);
  return res.json({ lote });
}
