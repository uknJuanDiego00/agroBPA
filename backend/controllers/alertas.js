import mongoose from "mongoose";
import Alerta from "../models/alertas.js";
import { fincasAccesiblesUsuario, usuarioTieneAccesoFinca } from "../middlewares/validar-finca.js";

export async function listarAlertas(req, res) {
  const filter = {};
  if (req.query.fincaId) {
    const permitido = await usuarioTieneAccesoFinca(req.usuario, req.query.fincaId);
    if (!permitido) return res.status(403).json({ msg: "No tiene acceso a la finca solicitada" });
    filter.fincaId = req.query.fincaId;
  } else {
    filter.fincaId = { $in: await fincasAccesiblesUsuario(req.usuario) };
  }
  if (req.query.tipoAlerta) filter.tipoAlerta = req.query.tipoAlerta;
  if (req.query.resuelta !== undefined) filter.resuelta = req.query.resuelta === "true";

  const items = await Alerta.find(filter).sort({ createdAt: -1 });
  return res.json({ items });
}

export async function resolverAlerta(req, res) {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ msg: "Identificador inválido" });
  const alerta = await Alerta.findById(id);
  if (!alerta) return res.status(404).json({ msg: "Alerta no encontrada" });
  const permitido = await usuarioTieneAccesoFinca(req.usuario, alerta.fincaId);
  if (!permitido) return res.status(403).json({ msg: "No tiene acceso a la finca solicitada" });

  alerta.resuelta = true;
  alerta.fechaResolucion = new Date();
  alerta.resueltaPor = req.usuario._id;
  await alerta.save();
  return res.json({ alerta });
}
