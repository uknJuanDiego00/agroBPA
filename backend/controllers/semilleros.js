import mongoose from "mongoose";
import Semillero from "../models/semilleros.js";
import Cultivo from "../models/cultivos.js";
import Lote from "../models/lotes.js";
import Alerta from "../models/alertas.js";
import { AppError } from "../helpers/http.js";
import { fincasAccesiblesUsuario, usuarioTieneAccesoFinca } from "../middlewares/validar-finca.js";
import { estimarRequerimientoSiembra } from "../services/estimacionSemillasService.js";
import * as semilleroService from "../services/semilleroService.js";
import { evaluarAlertasFinca } from "../services/alertaTrasplanteService.js";
import { registrarAuditoria } from "../services/auditoria.service.js";

async function verificarAccesoFincaO403(req, fincaId) {
  const permitido = await usuarioTieneAccesoFinca(req.usuario, fincaId);
  if (!permitido) {
    await registrarAuditoria(req, {
      accion: "ACCESO_DENEGADO_FINCA",
      fincaId,
      recurso: req.originalUrl,
    });
    throw new AppError(403, "No tiene acceso a la finca solicitada");
  }
}

export async function estimarSemillas(req, res) {
  const { fincaId, loteId, cultivoId, ...resto } = req.body;

  let lote = null;
  if (loteId) {
    lote = await Lote.findById(loteId).lean();
    if (!lote) throw new AppError(404, "El lote especificado no existe");
    if (fincaId && String(lote.fincaId) !== String(fincaId)) {
      throw new AppError(400, "El lote no pertenece a la finca indicada");
    }
    await verificarAccesoFincaO403(req, lote.fincaId);
  } else if (fincaId) {
    await verificarAccesoFincaO403(req, fincaId);
  }

  const cultivo = await Cultivo.findById(cultivoId).lean();
  const estimacion = estimarRequerimientoSiembra({
    cultivo,
    lote,
    ...resto,
  });

  await registrarAuditoria(req, {
    fincaId: lote?.fincaId || fincaId || null,
    accion: "ESTIMACION_SEMILLAS",
    recurso: req.originalUrl,
    detalles: {
      cultivoId,
      tipoPropagacion: resto.tipoPropagacion,
      tipoMaterial: resto.tipoMaterial,
      cantidadSugerida: estimacion.cantidadSugerida,
    },
  });

  return res.json({ estimacion });
}

export async function crearSemillero(req, res) {
  await verificarAccesoFincaO403(req, req.body.fincaId);
  const semillero = await semilleroService.crearSemillero(req.body, req.usuario, req);
  return res.status(201).json({ semillero });
}

export async function registrarSiembraDirecta(req, res) {
  await verificarAccesoFincaO403(req, req.body.fincaId);
  const cicloCultivo = await semilleroService.registrarSiembraDirecta(req.body, req.usuario, req);
  return res.status(201).json({
    msg: "Siembra directa registrada sin creación de semillero",
    cicloCultivo,
  });
}

export async function listarSemilleros(req, res) {
  const filter = {};
  if (req.query.fincaId) {
    await verificarAccesoFincaO403(req, req.query.fincaId);
    filter.fincaId = req.query.fincaId;
  } else {
    filter.fincaId = { $in: await fincasAccesiblesUsuario(req.usuario) };
  }
  if (req.query.cultivoId) filter.cultivoId = req.query.cultivoId;
  if (req.query.estado) filter.estado = req.query.estado;

  const items = await Semillero.find(filter)
    .populate("cultivoId", "nombreComun variedad diasSemilleroPromedio")
    .populate("loteDestinoId", "codigo nombre areaM2 estado")
    .sort({ createdAt: -1 });

  return res.json({ items });
}

export async function obtenerSemillero(req, res) {
  const { id } = req.params;
  const semillero = await Semillero.findById(id)
    .populate("cultivoId", "nombreComun variedad diasSemilleroPromedio")
    .populate("loteDestinoId", "codigo nombre areaM2 estado");
  if (!semillero) throw new AppError(404, "Semillero no encontrado");

  await verificarAccesoFincaO403(req, semillero.fincaId);
  return res.json({ semillero });
}

export async function registrarGerminacion(req, res) {
  const { id } = req.params;
  const existente = await Semillero.findById(id).select("fincaId").lean();
  if (!existente) throw new AppError(404, "Semillero no encontrado");
  await verificarAccesoFincaO403(req, existente.fincaId);

  const resultado = await semilleroService.registrarGerminacion(id, req.body, req.usuario, req);
  return res.status(201).json(resultado);
}

export async function trasladarSemillero(req, res) {
  const { id } = req.params;
  const existente = await Semillero.findById(id).select("fincaId").lean();
  if (!existente) throw new AppError(404, "Semillero no encontrado");
  await verificarAccesoFincaO403(req, existente.fincaId);

  const resultado = await semilleroService.trasladarALote(id, req.body, req.usuario, req);
  return res.status(201).json(resultado);
}

export async function evaluarAlertasTrasplante(req, res) {
  const { fincaId, fechaReferencia, diasAnticipacionPreventiva, diasRetrasoCritico } = req.body;
  await verificarAccesoFincaO403(req, fincaId);

  const resumen = await evaluarAlertasFinca({
    fincaId,
    usuarioId: req.usuario._id,
    fechaReferencia: fechaReferencia ? new Date(fechaReferencia) : new Date(),
    diasAnticipacionPreventiva: diasAnticipacionPreventiva ?? 3,
    diasRetrasoCritico: diasRetrasoCritico ?? 2,
    req,
  });

  return res.json(resumen);
}

export async function listarAlertasTrasplante(req, res) {
  const filter = { tipoAlerta: "Trasplante_Semillero" };
  if (req.query.fincaId) {
    await verificarAccesoFincaO403(req, req.query.fincaId);
    filter.fincaId = req.query.fincaId;
  } else {
    filter.fincaId = { $in: await fincasAccesiblesUsuario(req.usuario) };
  }
  if (req.query.resuelta !== undefined) {
    filter.resuelta = req.query.resuelta === "true";
  }

  const items = await Alerta.find(filter)
    .populate("semilleroId", "codigo estado fechaEstimadaTrasplante cantidadGerminadaAcumulada cantidadTrasladadaAcumulada")
    .sort({ createdAt: -1 });

  return res.json({ items });
}

export async function cancelarSemillero(req, res) {
  const { id } = req.params;
  const { __v, motivo } = req.body;

  const session = await mongoose.startSession();
  try {
    let semilleroActualizado;
    await session.withTransaction(async () => {
      const actual = await Semillero.findById(id).session(session);
      if (!actual) throw new AppError(404, "Semillero no encontrado");
      await verificarAccesoFincaO403(req, actual.fincaId);

      if (actual.estado === "TrasplantadoTotal" || actual.estado === "Cancelado") {
        throw new AppError(409, `No se puede cancelar un semillero en estado '${actual.estado}'`);
      }
      if (Number(actual.__v) !== Number(__v)) {
        throw new mongoose.Error.VersionError(actual, Number(__v), ["__v"]);
      }

      actual.estado = "Cancelado";
      if (motivo) {
        actual.observaciones = actual.observaciones
          ? `${actual.observaciones} | Cancelado: ${motivo}`
          : `Cancelado: ${motivo}`;
      }
      semilleroActualizado = await actual.save({ session });

      await Alerta.updateMany(
        { fincaId: actual.fincaId, semilleroId: actual._id, tipoAlerta: "Trasplante_Semillero", resuelta: false },
        { $set: { resuelta: true, fechaResolucion: new Date(), resueltaPor: req.usuario._id } },
        { session }
      );

      await registrarAuditoria(req, {
        usuarioId: req.usuario._id,
        fincaId: actual.fincaId,
        accion: "MODIFICACION_RECURSO",
        recurso: req.originalUrl,
        detalles: { tipo: "Semillero", id: actual._id, nuevoEstado: "Cancelado", motivo: motivo || null },
        session,
      });
    });

    return res.json({ semillero: semilleroActualizado });
  } finally {
    await session.endSession();
  }
}
