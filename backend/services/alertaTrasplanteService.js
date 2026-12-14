import Alerta from "../models/alertas.js";
import Semillero from "../models/semilleros.js";
import { AppError } from "../helpers/http.js";
import { registrarAuditoria } from "./auditoria.service.js";

const MS_POR_DIA = 24 * 60 * 60 * 1000;

function inicioDiaUTC(fecha) {
  const d = new Date(fecha);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * RQF46: Evalúa las reglas de alerta de trasplante inmediato para un semillero.
 * Reglas explícitas y parametrizables (sin constantes ocultas sin control):
 * - TRASPLANTE_VENCIDO (Crítica): superó fechaLimiteTrasplante (o diasRetrasoCritico tras fechaEstimadaTrasplante).
 * - TRASPLANTE_INMEDIATO (Crítica): llegó o pasó fechaEstimadaTrasplante y hay plántulas germinadas pendientes.
 * - TRASPLANTE_PROXIMO (Advertencia): faltan entre 1 y diasAnticipacionPreventiva días.
 * Evita duplicar alertas abiertas equivalentes (RQF23/RQF46).
 */
export function evaluarReglaSemillero(
  semillero,
  { fechaReferencia = new Date(), diasAnticipacionPreventiva = 3, diasRetrasoCritico = 2 } = {}
) {
  if (!semillero || semillero.estado === "Cancelado" || semillero.estado === "TrasplantadoTotal") {
    return null;
  }

  const disponibles = (semillero.cantidadGerminadaAcumulada || 0) - (semillero.cantidadTrasladadaAcumulada || 0);
  if (disponibles <= 0) {
    return null;
  }

  const diaRef = inicioDiaUTC(fechaReferencia);
  const diaEstimado = inicioDiaUTC(semillero.fechaEstimadaTrasplante);
  const diasRestantes = Math.round((diaEstimado - diaRef) / MS_POR_DIA);

  const diaLimite = semillero.fechaLimiteTrasplante ? inicioDiaUTC(semillero.fechaLimiteTrasplante) : null;
  const vencidoPorLimite = diaLimite != null && diaRef > diaLimite;
  const vencidoPorRetraso = diasRestantes < -Math.abs(Number(diasRetrasoCritico));

  if (vencidoPorLimite || vencidoPorRetraso) {
    return {
      claveRegla: "TRASPLANTE_VENCIDO",
      severidad: "Crítica",
      titulo: `Trasplante vencido para semillero ${semillero.codigo}`,
      mensaje: `El semillero ${semillero.codigo} superó la ventana óptima de trasplante (${Math.abs(diasRestantes)} día(s) de retraso) y mantiene ${disponibles} plántula(s) pendientes de traslado a campo.`,
      recomendacionBpa:
        "Trasladar de inmediato al lote destino para evitar pérdida de vigor, etiolación o estrés radicular.",
      diasRestantes,
      disponibles,
    };
  }

  if (diasRestantes <= 0) {
    return {
      claveRegla: "TRASPLANTE_INMEDIATO",
      severidad: "Crítica",
      titulo: `Trasplante inmediato requerido: semillero ${semillero.codigo}`,
      mensaje: `El semillero ${semillero.codigo} cumplió su tiempo proyectado en semillero y tiene ${disponibles} plántula(s) listas para traslado inmediato a campo.`,
      recomendacionBpa:
        "Ejecutar el trasplante en el menor tiempo posible manteniendo humedad adecuada en el cepellón.",
      diasRestantes,
      disponibles,
    };
  }

  const anticipacion = Number(diasAnticipacionPreventiva);
  if (Number.isFinite(anticipacion) && anticipacion > 0 && diasRestantes <= anticipacion) {
    return {
      claveRegla: "TRASPLANTE_PROXIMO",
      severidad: "Advertencia",
      titulo: `Trasplante próximo en ${diasRestantes} día(s): semillero ${semillero.codigo}`,
      mensaje: `El semillero ${semillero.codigo} estará listo para trasplante en ${diasRestantes} día(s) con ${disponibles} plántula(s) germinadas disponibles.`,
      recomendacionBpa:
        "Verificar preparación del lote destino, humedad de suelo y disponibilidad de operarios para el trasplante.",
      diasRestantes,
      disponibles,
    };
  }

  return null;
}

export async function sincronizarAlertaSemillero({
  semillero,
  usuarioId = null,
  fechaReferencia = new Date(),
  diasAnticipacionPreventiva = 3,
  diasRetrasoCritico = 2,
  session = null,
  req = null,
}) {
  const evaluacion = evaluarReglaSemillero(semillero, {
    fechaReferencia,
    diasAnticipacionPreventiva,
    diasRetrasoCritico,
  });

  if (!evaluacion) {
    return { alerta: null, creada: false, evaluacion: null };
  }

  const existente = await Alerta.findOne(
    {
      fincaId: semillero.fincaId,
      semilleroId: semillero._id,
      tipoAlerta: "Trasplante_Semillero",
      claveRegla: evaluacion.claveRegla,
      resuelta: false,
    },
    null,
    session ? { session } : undefined
  );

  if (existente) {
    return { alerta: existente, creada: false, evaluacion };
  }

  // Si escaló de regla (ej. de PROXIMO a INMEDIATO o VENCIDO), cerrar la preventiva previa
  await Alerta.updateMany(
    {
      fincaId: semillero.fincaId,
      semilleroId: semillero._id,
      tipoAlerta: "Trasplante_Semillero",
      claveRegla: { $ne: evaluacion.claveRegla },
      resuelta: false,
    },
    {
      $set: {
        resuelta: true,
        fechaResolucion: new Date(),
        resueltaPor: usuarioId || null,
      },
    },
    session ? { session } : undefined
  );

  const [alerta] = await Alerta.create(
    [
      {
        fincaId: semillero.fincaId,
        loteId: semillero.loteDestinoId || null,
        semilleroId: semillero._id,
        tipoAlerta: "Trasplante_Semillero",
        claveRegla: evaluacion.claveRegla,
        severidad: evaluacion.severidad,
        titulo: evaluacion.titulo,
        mensaje: evaluacion.mensaje,
        recomendacionBpa: evaluacion.recomendacionBpa,
        generadaPorUsuarioId: usuarioId || null,
        metadatos: {
          codigoSemillero: semillero.codigo,
          diasRestantes: evaluacion.diasRestantes,
          plantulasDisponibles: evaluacion.disponibles,
          fechaEstimadaTrasplante: semillero.fechaEstimadaTrasplante,
        },
      },
    ],
    session ? { session } : undefined
  );

  if (semillero.estado !== "ListoParaTrasplante" && evaluacion.diasRestantes <= 0) {
    await Semillero.updateOne(
      { _id: semillero._id, estado: { $in: ["Activo", "Germinando"] } },
      { $set: { estado: "ListoParaTrasplante" } },
      session ? { session } : undefined
    );
  }

  await registrarAuditoria(req, {
    usuarioId,
    fincaId: semillero.fincaId,
    accion: "ALERTA_TRASPLANTE",
    recurso: req?.originalUrl || "/api/semilleros/alertas/evaluar",
    detalles: {
      semilleroId: semillero._id,
      alertaId: alerta._id,
      claveRegla: evaluacion.claveRegla,
      severidad: evaluacion.severidad,
    },
    session,
  });

  return { alerta, creada: true, evaluacion };
}

export async function evaluarAlertasFinca({
  fincaId,
  usuarioId,
  fechaReferencia = new Date(),
  diasAnticipacionPreventiva = 3,
  diasRetrasoCritico = 2,
  req = null,
}) {
  if (diasAnticipacionPreventiva < 0 || diasRetrasoCritico < 0) {
    throw new AppError(400, "Los parámetros de días para reglas de alerta no pueden ser negativos");
  }

  const semilleros = await Semillero.find({
    fincaId,
    estado: { $in: ["Activo", "Germinando", "ListoParaTrasplante", "TrasplantadoParcial"] },
  });

  const resultados = [];
  for (const semillero of semilleros) {
    const res = await sincronizarAlertaSemillero({
      semillero,
      usuarioId,
      fechaReferencia,
      diasAnticipacionPreventiva,
      diasRetrasoCritico,
      req,
    });
    if (res.alerta) {
      resultados.push({
        semilleroId: semillero._id,
        codigo: semillero.codigo,
        claveRegla: res.evaluacion.claveRegla,
        creada: res.creada,
        alerta: res.alerta,
      });
    }
  }

  return {
    evaluados: semilleros.length,
    alertasActivas: resultados.length,
    alertasNuevas: resultados.filter((r) => r.creada).length,
    resultados,
  };
}
