import mongoose from "mongoose";
import Semillero from "../models/semilleros.js";
import Cultivo from "../models/cultivos.js";
import Finca from "../models/fincas.js";
import Lote from "../models/lotes.js";
import CicloCultivo from "../models/ciclos_cultivo.js";
import Alerta from "../models/alertas.js";
import { AppError } from "../helpers/http.js";
import { calcularDuracionSemillero } from "./estimacionSemillasService.js";
import { sincronizarAlertaSemillero } from "./alertaTrasplanteService.js";
import { registrarAuditoria } from "./auditoria.service.js";

function extraerPropiedades(cultivo) {
  return {
    diasSemilleroMin: cultivo.diasSemilleroMin ?? null,
    diasSemilleroMax: cultivo.diasSemilleroMax ?? null,
    diasSemilleroPromedio: cultivo.diasSemilleroPromedio ?? null,
    porcentajeGerminacion: cultivo.porcentajeGerminacion ?? null,
    porcentajePerdidaSemillero: cultivo.porcentajePerdidaSemillero ?? null,
  };
}

/**
 * RQF43 + RQF44-a + RQF45:
 * Crea un semillero únicamente si tipoPropagacion es 'trasplante'.
 * Si envían siembra directa, la rechaza explícitamente.
 */
export async function crearSemillero(payload, usuario, req = null) {
  const {
    fincaId,
    loteDestinoId = null,
    cultivoId,
    codigo,
    tipoPropagacion = "trasplante",
    tipoMaterial,
    cantidadSembrada,
    fechaSiembra,
    duracionEstimadaDias,
    observaciones,
  } = payload;

  if (tipoPropagacion !== "trasplante") {
    throw new AppError(
      400,
      "Solo la propagación por trasplante crea un semillero. La siembra directa debe registrarse directamente como ciclo de cultivo sin semillero."
    );
  }

  const [finca, cultivo] = await Promise.all([
    Finca.findById(fincaId).lean(),
    Cultivo.findById(cultivoId).lean(),
  ]);

  if (!finca || finca.estado === false) {
    throw new AppError(404, "La finca especificada no existe o está inactiva");
  }
  if (!cultivo || cultivo.estado === false) {
    throw new AppError(404, "El cultivo especificado no existe o está inactivo en el catálogo");
  }

  if (loteDestinoId) {
    const lote = await Lote.findById(loteDestinoId).lean();
    if (!lote) {
      throw new AppError(404, "El lote destino especificado no existe");
    }
    if (String(lote.fincaId) !== String(fincaId)) {
      throw new AppError(400, "El lote destino no pertenece a la finca indicada");
    }
  }

  const proyeccion = calcularDuracionSemillero({
    cultivo,
    fechaSiembra,
    duracionDiasManual: duracionEstimadaDias,
  });

  const session = await mongoose.startSession();
  try {
    let creado;
    await session.withTransaction(async () => {
      const [doc] = await Semillero.create(
        [
          {
            fincaId,
            loteDestinoId: loteDestinoId || null,
            cultivoId,
            codigo: String(codigo).trim(),
            tipoPropagacion: "trasplante",
            tipoMaterial,
            cantidadSembrada: Number(cantidadSembrada),
            cantidadGerminadaAcumulada: 0,
            cantidadTrasladadaAcumulada: 0,
            fechaSiembra: new Date(fechaSiembra),
            duracionEstimadaDias: proyeccion.duracionEstimadaDias,
            fechaMinimaTrasplante: proyeccion.fechaMinimaTrasplante,
            fechaEstimadaTrasplante: proyeccion.fechaEstimadaTrasplante,
            fechaLimiteTrasplante: proyeccion.fechaLimiteTrasplante,
            parametrosCalculo: {
              ...extraerPropiedades(cultivo),
              fuenteDuracion: proyeccion.fuenteDuracion,
            },
            estado: "Activo",
            observaciones,
            registradoPor: usuario._id,
            fechaRegistro: new Date(),
          },
        ],
        { session }
      );

      creado = doc;

      await registrarAuditoria(req, {
        usuarioId: usuario._id,
        fincaId,
        accion: "CREACION_SEMILLERO",
        recurso: req?.originalUrl || "/api/semilleros",
        detalles: {
          semilleroId: doc._id,
          codigo: doc.codigo,
          tipoMaterial,
          cantidadSembrada: doc.cantidadSembrada,
          duracionEstimadaDias: doc.duracionEstimadaDias,
        },
        session,
      });
    });

    return creado;
  } finally {
    await session.endSession();
  }
}

/**
 * RQF43: Registra siembra directa en lote (crea CicloCultivo y actualiza Lote sin crear Semillero).
 */
export async function registrarSiembraDirecta(payload, usuario, req = null) {
  const {
    fincaId,
    loteId,
    cultivoId,
    tipoPropagacion = "directa",
    fechaSiembra,
    cantidadPlantas,
    distanciaEntrePlantasM,
    distanciaEntreSurcosM,
    densidadPlantasM2,
  } = payload;

  if (tipoPropagacion !== "directa") {
    throw new AppError(
      400,
      "Este flujo solo procesa siembra directa. Para trasplante cree primero el semillero en /api/semilleros."
    );
  }

  const [finca, lote, cultivo] = await Promise.all([
    Finca.findById(fincaId).lean(),
    Lote.findById(loteId).lean(),
    Cultivo.findById(cultivoId).lean(),
  ]);

  if (!finca || finca.estado === false) {
    throw new AppError(404, "La finca especificada no existe o está inactiva");
  }
  if (!lote) {
    throw new AppError(404, "El lote especificado no existe");
  }
  if (String(lote.fincaId) !== String(fincaId)) {
    throw new AppError(400, "El lote no pertenece a la finca indicada");
  }
  if (!cultivo || cultivo.estado === false) {
    throw new AppError(404, "El cultivo especificado no existe o está inactivo en el catálogo");
  }

  const fechaSiembraDate = new Date(fechaSiembra);
  const fechaEstimadaCosecha = cultivo.cicloDiasPromedio
    ? new Date(fechaSiembraDate.getTime() + cultivo.cicloDiasPromedio * 24 * 60 * 60 * 1000)
    : undefined;

  const session = await mongoose.startSession();
  try {
    let cicloCreado;
    await session.withTransaction(async () => {
      const [ciclo] = await CicloCultivo.create(
        [
          {
            fincaId,
            loteId,
            cultivoId,
            tipoPropagacion: "directa",
            semilleroId: null,
            cantidadPlantas,
            distanciaEntrePlantasM,
            distanciaEntreSurcosM,
            densidadPlantasM2,
            fechaSiembra: fechaSiembraDate,
            fechaEstimadaCosecha,
            estado: "Activo",
            registradoPor: usuario._id,
            fechaRegistro: new Date(),
          },
        ],
        { session }
      );

      await Lote.updateOne(
        { _id: loteId },
        { $set: { estado: "Sembrado", cultivoActualId: cultivoId } },
        { session }
      );

      cicloCreado = ciclo;

      await registrarAuditoria(req, {
        usuarioId: usuario._id,
        fincaId,
        accion: "SIEMBRA_DIRECTA",
        recurso: req?.originalUrl || "/api/semilleros/siembra-directa",
        detalles: {
          cicloCultivoId: ciclo._id,
          loteId,
          cultivoId,
        },
        session,
      });
    });

    return cicloCreado;
  } finally {
    await session.endSession();
  }
}

/**
 * RQF44-b: Registra evento inmutable de germinación con control atómico de tope:
 * nunca germinar más de lo sembrado ni sobrescribir historial.
 */
export async function registrarGerminacion(semilleroId, payload, usuario, req = null) {
  const { cantidadGerminada, fecha = new Date(), observaciones } = payload;
  const cantidad = Number(cantidadGerminada);
  if (!Number.isInteger(cantidad) || cantidad < 1) {
    throw new AppError(400, "cantidadGerminada debe ser un número entero mayor o igual a 1");
  }

  const fechaEvento = new Date(fecha);
  if (Number.isNaN(fechaEvento.getTime())) {
    throw new AppError(400, "La fecha de germinación no es válida");
  }

  const session = await mongoose.startSession();
  try {
    let resultado;
    await session.withTransaction(async () => {
      const actual = await Semillero.findById(semilleroId).session(session);
      if (!actual) {
        throw new AppError(404, "Semillero no encontrado");
      }
      if (["Cancelado", "TrasplantadoTotal"].includes(actual.estado)) {
        throw new AppError(
          409,
          `No se puede registrar germinación en un semillero con estado '${actual.estado}'`
        );
      }
      if (fechaEvento < new Date(actual.fechaSiembra)) {
        throw new AppError(
          400,
          "La fecha de germinación no puede ser anterior a la fecha de siembra del semillero"
        );
      }

      const nuevoAcumulado = actual.cantidadGerminadaAcumulada + cantidad;
      if (nuevoAcumulado > actual.cantidadSembrada) {
        const restante = actual.cantidadSembrada - actual.cantidadGerminadaAcumulada;
        throw new AppError(
          409,
          `No se puede germinar más de lo sembrado. Sembrado: ${actual.cantidadSembrada}, germinado previo: ${actual.cantidadGerminadaAcumulada}, máximo registrable: ${restante}.`
        );
      }

      const porcentajeAcumulado = Number(((nuevoAcumulado / actual.cantidadSembrada) * 100).toFixed(2));
      const nuevoEstado = ["Activo", "Germinando"].includes(actual.estado)
        ? fechaEvento >= new Date(actual.fechaEstimadaTrasplante)
          ? "ListoParaTrasplante"
          : "Germinando"
        : actual.estado;

      const actualizado = await Semillero.findOneAndUpdate(
        {
          _id: semilleroId,
          estado: { $nin: ["Cancelado", "TrasplantadoTotal"] },
          $expr: {
            $lte: [{ $add: ["$cantidadGerminadaAcumulada", cantidad] }, "$cantidadSembrada"],
          },
        },
        {
          $inc: { cantidadGerminadaAcumulada: cantidad },
          $set: { estado: nuevoEstado },
          $push: {
            historialGerminacion: {
              cantidadGerminada: cantidad,
              porcentajeAcumulado,
              fecha: fechaEvento,
              observaciones,
              usuarioId: usuario._id,
              registradoEn: new Date(),
            },
          },
        },
        { new: true, runValidators: true, session }
      );

      if (!actualizado) {
        throw new AppError(
          409,
          "Conflicto concurrente al registrar germinación: el acumulado superaría la cantidad sembrada"
        );
      }

      const alertaSync = await sincronizarAlertaSemillero({
        semillero: actualizado,
        usuarioId: usuario._id,
        fechaReferencia: fechaEvento,
        session,
        req,
      });

      await registrarAuditoria(req, {
        usuarioId: usuario._id,
        fincaId: actualizado.fincaId,
        accion: "REGISTRO_GERMINACION",
        recurso: req?.originalUrl || `/api/semilleros/${semilleroId}/germinacion`,
        detalles: {
          semilleroId: actualizado._id,
          cantidadGerminada: cantidad,
          cantidadGerminadaAcumulada: actualizado.cantidadGerminadaAcumulada,
          porcentajeAcumulado,
        },
        session,
      });

      resultado = {
        semillero: await Semillero.findById(actualizado._id).session(session),
        alertaGenerada: alertaSync.creada ? alertaSync.alerta : null,
      };
    });

    return resultado;
  } finally {
    await session.endSession();
  }
}

/**
 * RQF44-c: Traslado atómico desde semillero hacia lote destino en campo.
 * - Valida que no se traslade más de lo germinado.
 * - Actualiza Semillero (acumulado + historial append-only + estado),
 *   crea/actualiza CicloCultivo, actualiza estado/cultivo de Lote,
 *   cierra alerta de trasplante si ya no quedan plántulas pendientes
 *   y registra Auditoria dentro de una única transacción MongoDB.
 */
export async function trasladarALote(semilleroId, payload, usuario, req = null, hooks = {}) {
  const {
    loteDestinoId,
    cicloCultivoId = null,
    cantidadTrasladada,
    fechaTraslado = new Date(),
    distanciaEntrePlantasM,
    distanciaEntreSurcosM,
    observaciones,
  } = payload;

  const cantidad = Number(cantidadTrasladada);
  if (!Number.isInteger(cantidad) || cantidad < 1) {
    throw new AppError(400, "cantidadTrasladada debe ser un número entero mayor o igual a 1");
  }

  const fechaEvento = new Date(fechaTraslado);
  if (Number.isNaN(fechaEvento.getTime())) {
    throw new AppError(400, "La fecha de traslado no es válida");
  }

  const session = await mongoose.startSession();
  try {
    let resultado;
    await session.withTransaction(async () => {
      const actual = await Semillero.findById(semilleroId).session(session);
      if (!actual) {
        throw new AppError(404, "Semillero no encontrado");
      }
      if (["Cancelado", "TrasplantadoTotal"].includes(actual.estado)) {
        throw new AppError(409, `No se puede trasladar desde un semillero con estado '${actual.estado}'`);
      }
      if (fechaEvento < new Date(actual.fechaSiembra)) {
        throw new AppError(400, "La fecha de traslado no puede ser anterior a la fecha de siembra del semillero");
      }

      const lote = await Lote.findById(loteDestinoId).session(session);
      if (!lote) {
        throw new AppError(404, "El lote destino no existe");
      }
      if (String(lote.fincaId) !== String(actual.fincaId)) {
        throw new AppError(400, "El lote destino no pertenece a la misma finca del semillero");
      }
      if (lote.estado === "En Descanso") {
        throw new AppError(409, "No se puede trasladar a un lote que está 'En Descanso'");
      }

      const cultivo = await Cultivo.findById(actual.cultivoId).session(session);
      if (!cultivo) {
        throw new AppError(404, "El cultivo asociado al semillero no existe en el catálogo");
      }

      const disponibles = actual.cantidadGerminadaAcumulada - actual.cantidadTrasladadaAcumulada;
      if (cantidad > disponibles) {
        throw new AppError(
          409,
          `No se puede trasladar más de lo germinado disponible. Germinado: ${actual.cantidadGerminadaAcumulada}, ya trasladado: ${actual.cantidadTrasladadaAcumulada}, disponible: ${disponibles}.`
        );
      }

      let cicloDestino;
      if (cicloCultivoId) {
        cicloDestino = await CicloCultivo.findById(cicloCultivoId).session(session);
        if (!cicloDestino) {
          throw new AppError(404, "El ciclo de cultivo indicado no existe");
        }
        if (
          String(cicloDestino.fincaId) !== String(actual.fincaId) ||
          String(cicloDestino.loteId) !== String(lote._id) ||
          String(cicloDestino.cultivoId) !== String(actual.cultivoId)
        ) {
          throw new AppError(
            400,
            "El ciclo de cultivo indicado no coincide con la finca, lote o cultivo del semillero"
          );
        }
        cicloDestino.cantidadPlantas = (cicloDestino.cantidadPlantas || 0) + cantidad;
        cicloDestino.tipoPropagacion = "trasplante";
        cicloDestino.semilleroId = actual._id;
        await cicloDestino.save({ session });
      } else {
        const fechaEstimadaCosecha = cultivo.cicloDiasPromedio
          ? new Date(fechaEvento.getTime() + cultivo.cicloDiasPromedio * 24 * 60 * 60 * 1000)
          : undefined;
        const dp = distanciaEntrePlantasM ?? cultivo.distanciaEntrePlantasM;
        const ds = distanciaEntreSurcosM ?? cultivo.distanciaEntreSurcosM;
        const densidadPlantasM2 = dp && ds ? Number((1 / (dp * ds)).toFixed(4)) : undefined;

        const [nuevoCiclo] = await CicloCultivo.create(
          [
            {
              fincaId: actual.fincaId,
              loteId: lote._id,
              cultivoId: actual.cultivoId,
              tipoPropagacion: "trasplante",
              semilleroId: actual._id,
              cantidadPlantas: cantidad,
              distanciaEntrePlantasM: dp,
              distanciaEntreSurcosM: ds,
              densidadPlantasM2,
              fechaSiembra: fechaEvento,
              fechaEstimadaCosecha,
              estado: "Activo",
              registradoPor: usuario._id,
              fechaRegistro: new Date(),
            },
          ],
          { session }
        );
        cicloDestino = nuevoCiclo;
      }

      const nuevoTrasladado = actual.cantidadTrasladadaAcumulada + cantidad;
      const nuevoEstado =
        nuevoTrasladado === actual.cantidadSembrada ? "TrasplantadoTotal" : "TrasplantadoParcial";

      const semilleroActualizado = await Semillero.findOneAndUpdate(
        {
          _id: semilleroId,
          estado: { $nin: ["Cancelado", "TrasplantadoTotal"] },
          $expr: {
            $lte: [{ $add: ["$cantidadTrasladadaAcumulada", cantidad] }, "$cantidadGerminadaAcumulada"],
          },
        },
        {
          $inc: { cantidadTrasladadaAcumulada: cantidad },
          $set: {
            estado: nuevoEstado,
            loteDestinoId: actual.loteDestinoId || lote._id,
          },
          $push: {
            historialTraslados: {
              loteDestinoId: lote._id,
              cicloCultivoId: cicloDestino._id,
              cantidadTrasladada: cantidad,
              fechaTraslado: fechaEvento,
              observaciones,
              usuarioId: usuario._id,
              registradoEn: new Date(),
            },
          },
        },
        { new: true, runValidators: true, session }
      );

      if (!semilleroActualizado) {
        throw new AppError(
          409,
          "Conflicto concurrente al registrar traslado: la cantidad supera lo germinado disponible"
        );
      }

      if (typeof hooks.afterSemilleroUpdate === "function") {
        await hooks.afterSemilleroUpdate(session);
      }

      const loteActualizado = await Lote.findByIdAndUpdate(
        lote._id,
        {
          $set: {
            estado: "Sembrado",
            cultivoActualId: actual.cultivoId,
          },
        },
        { new: true, session }
      );

      // Si ya no quedan plántulas germinadas pendientes por trasladar, resolver alertas abiertas del semillero
      if (semilleroActualizado.cantidadGerminadaAcumulada === semilleroActualizado.cantidadTrasladadaAcumulada) {
        await Alerta.updateMany(
          {
            fincaId: actual.fincaId,
            semilleroId: actual._id,
            tipoAlerta: "Trasplante_Semillero",
            resuelta: false,
          },
          {
            $set: {
              resuelta: true,
              fechaResolucion: new Date(),
              resueltaPor: usuario._id,
            },
          },
          { session }
        );
      }

      await registrarAuditoria(req, {
        usuarioId: usuario._id,
        fincaId: actual.fincaId,
        accion: "TRASLADO_SEMILLERO",
        recurso: req?.originalUrl || `/api/semilleros/${semilleroId}/traslado`,
        detalles: {
          semilleroId: actual._id,
          loteDestinoId: lote._id,
          cicloCultivoId: cicloDestino._id,
          cantidadTrasladada: cantidad,
          cantidadTrasladadaAcumulada: semilleroActualizado.cantidadTrasladadaAcumulada,
        },
        session,
      });

      resultado = {
        semillero: semilleroActualizado,
        cicloCultivo: cicloDestino,
        lote: loteActualizado,
      };
    });

    return resultado;
  } finally {
    await session.endSession();
  }
}
