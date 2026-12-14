import mongoose from "mongoose";
import Cultivo from "../models/cultivos.js";
import { registrarAuditoria } from "../services/auditoria.service.js";
import { parseVersion, updateWithOptimisticConcurrency } from "../helpers/concurrencia.js";
import { AppError } from "../helpers/http.js";

const CAMPOS_CULTIVO = [
  "nombreComun",
  "nombreCientifico",
  "variedad",
  "densidadSiembraRecomendada",
  "distanciaEntrePlantasM",
  "distanciaEntreSurcosM",
  "porcentajeGerminacion",
  "porcentajePerdidaSemillero",
  "semillasPorGramo",
  "pesoMilSemillasG",
  "diasSemilleroMin",
  "diasSemilleroMax",
  "diasSemilleroPromedio",
  "cicloDiasPromedio",
  "temperaturaOptima",
  "humedadOptima",
  "estado",
];

export async function crearCultivo(req, res) {
  const data = {};
  for (const c of CAMPOS_CULTIVO) if (req.body[c] !== undefined) data[c] = req.body[c];
  const cultivo = await Cultivo.create(data);
  await registrarAuditoria(req, {
    accion: "CREACION_RECURSO",
    recurso: req.originalUrl,
    detalles: { tipo: "Cultivo", id: cultivo._id },
  });
  return res.status(201).json({ cultivo });
}

export async function listarCultivos(req, res) {
  const filter = {};
  if (req.query.estado !== undefined) filter.estado = req.query.estado === "true";
  if (req.query.q) {
    filter.nombreComun = { $regex: String(req.query.q).trim(), $options: "i" };
  }
  const items = await Cultivo.find(filter).sort({ nombreComun: 1 });
  return res.json({ items });
}

export async function obtenerCultivo(req, res) {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ msg: "Identificador inválido" });
  const cultivo = await Cultivo.findById(id);
  if (!cultivo) return res.status(404).json({ msg: "Cultivo no encontrado" });
  return res.json({ cultivo });
}

export async function actualizarCultivo(req, res) {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ msg: "Identificador inválido" });
  const { hasV, v } = parseVersion(req.body);
  if (!hasV) throw new AppError(400, "Debe enviar __v para control de concurrencia");
  const data = {};
  for (const c of CAMPOS_CULTIVO) if (req.body[c] !== undefined) data[c] = req.body[c];
  const cultivo = await updateWithOptimisticConcurrency(Cultivo, id, data, v);
  if (!cultivo) return res.status(404).json({ msg: "Cultivo no encontrado" });
  return res.json({ cultivo });
}
