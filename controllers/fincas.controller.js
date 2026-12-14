import Finca from "../models/fincas.js";
import Usuario from "../models/usuarios.js";
import { registrarAuditoria } from "../services/auditoria.service.js";
import { usuarioTieneAccesoFinca } from "../middlewares/validar-finca.js";
import { parseVersion, updateWithOptimisticConcurrency } from "../helpers/concurrencia.js";
import { AppError } from "../helpers/http.js";

function camposPermitidosCreate() {
  return ["nombre", "ubicacion", "codigoIca", "areaTotalM2", "estado"];
}
function camposPermitidosUpdate() {
  return ["nombre", "ubicacion", "codigoIca", "areaTotalM2", "estado"];
}

export async function crearFinca(req, res) {
  const data = {};
  for (const c of camposPermitidosCreate()) if (req.body[c] !== undefined) data[c] = req.body[c];
  data.productorId = req.usuario._id;
  data.usuariosAsignados = [{ usuarioId: req.usuario._id, rolEnFinca: req.usuario.rol, fechaAsignacion: new Date() }];

  const finca = await Finca.create(data);
  await Usuario.findByIdAndUpdate(req.usuario._id, { $addToSet: { fincas: finca._id } });
  await registrarAuditoria(req, { accion: "CREACION_RECURSO", fincaId: finca._id, recurso: req.originalUrl, detalles: { tipo: "Finca", id: finca._id } });
  return res.status(201).json({ finca });
}

export async function listarFincas(req, res) {
  const ids = (req.usuario.fincas || []).map((id) => id);
  // También incluir fincas donde aparezca en usuariosAsignados o sea productor
  const fincas = await Finca.find({
    $or: [{ _id: { $in: ids } }, { productorId: req.usuario._id }, { "usuariosAsignados.usuarioId": req.usuario._id }],
  }).sort({ createdAt: -1 });
  await registrarAuditoria(req, { accion: "CONSULTA_RECURSO", recurso: req.originalUrl, detalles: { tipo: "Finca", cantidad: fincas.length } });
  return res.json({ fincas });
}

export async function obtenerFinca(req, res) {
  const { id } = req.params;
  const permitido = await usuarioTieneAccesoFinca(req.usuario, id);
  if (!permitido) {
    await registrarAuditoria(req, { accion: "ACCESO_DENEGADO_FINCA", fincaId: id, recurso: req.originalUrl });
    return res.status(403).json({ msg: "No tiene acceso a la finca solicitada" });
  }
  const finca = await Finca.findById(id);
  if (!finca) return res.status(404).json({ msg: "Finca no encontrada" });
  return res.json({ finca });
}

export async function actualizarFinca(req, res) {
  const { id } = req.params;
  const permitido = await usuarioTieneAccesoFinca(req.usuario, id);
  if (!permitido) {
    await registrarAuditoria(req, { accion: "ACCESO_DENEGADO_FINCA", fincaId: id, recurso: req.originalUrl });
    return res.status(403).json({ msg: "No tiene acceso a la finca solicitada" });
  }
  // Solo productor dueño o rol Productor con acceso? reforzar: productorId
  const fincaActual = await Finca.findById(id);
  if (!fincaActual) return res.status(404).json({ msg: "Finca no encontrada" });
  if (String(fincaActual.productorId) !== String(req.usuario._id) && req.usuario.rol !== "Productor") {
    return res.status(403).json({ msg: "No tiene permisos para modificar esta finca" });
  }

  const { hasV, v } = parseVersion(req.body);
  if (!hasV) throw new AppError(400, "Debe enviar __v para control de concurrencia");

  const data = {};
  for (const c of camposPermitidosUpdate()) if (req.body[c] !== undefined) data[c] = req.body[c];
  // Nunca permitir cambiar productorId/usuariosAsignados por esta ruta
  const finca = await updateWithOptimisticConcurrency(Finca, id, data, v);
  await registrarAuditoria(req, { accion: "MODIFICACION_RECURSO", fincaId: id, recurso: req.originalUrl, detalles: { tipo: "Finca", id } });
  return res.json({ finca });
}

export async function eliminarFinca(req, res) {
  const { id } = req.params;
  const fincaActual = await Finca.findById(id);
  if (!fincaActual) return res.status(404).json({ msg: "Finca no encontrada" });
  if (String(fincaActual.productorId) !== String(req.usuario._id)) {
    await registrarAuditoria(req, { accion: "ACCESO_DENEGADO_FINCA", fincaId: id, recurso: req.originalUrl });
    return res.status(403).json({ msg: "Solo el productor responsable puede eliminar la finca" });
  }
  fincaActual.estado = false;
  await fincaActual.save();
  await registrarAuditoria(req, { accion: "ELIMINACION_RECURSO", fincaId: id, recurso: req.originalUrl, detalles: { tipo: "Finca", id } });
  return res.json({ msg: "Finca desactivada", finca: fincaActual });
}
