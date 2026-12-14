import mongoose from "mongoose";
import CicloCultivo from "../models/ciclos_cultivo.js";
import { fincasAccesiblesUsuario, usuarioTieneAccesoFinca } from "../middlewares/validar-finca.js";

export async function listarCiclos(req, res) {
  const filter = {};
  if (req.query.fincaId) {
    const permitido = await usuarioTieneAccesoFinca(req.usuario, req.query.fincaId);
    if (!permitido) return res.status(403).json({ msg: "No tiene acceso a la finca solicitada" });
    filter.fincaId = req.query.fincaId;
  } else {
    filter.fincaId = { $in: await fincasAccesiblesUsuario(req.usuario) };
  }
  if (req.query.loteId) filter.loteId = req.query.loteId;
  const items = await CicloCultivo.find(filter)
    .populate("cultivoId", "nombreComun variedad")
    .populate("loteId", "codigo nombre areaM2 estado")
    .sort({ createdAt: -1 });
  return res.json({ items });
}

export async function obtenerCiclo(req, res) {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ msg: "Identificador inválido" });
  const ciclo = await CicloCultivo.findById(id)
    .populate("cultivoId", "nombreComun variedad")
    .populate("loteId", "codigo nombre areaM2 estado");
  if (!ciclo) return res.status(404).json({ msg: "Ciclo de cultivo no encontrado" });
  const permitido = await usuarioTieneAccesoFinca(req.usuario, ciclo.fincaId);
  if (!permitido) return res.status(403).json({ msg: "No tiene acceso a la finca solicitada" });
  return res.json({ cicloCultivo: ciclo });
}
