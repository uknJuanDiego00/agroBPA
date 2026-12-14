const { Op } = require('sequelize');
const Alerta = require('../models/alertas');
const Lote = require('../models/lotes');
const Finca = require('../models/fincas');
const CicloCultivo = require('../models/ciclos_cultivo');
const Cultivo = require('../models/cultivos');
const { obtenerClimaPorCoordenadas, MeteoServiceError } = require('../services/meteoService');
const { generarYGuardarAlertas, inferirEtapaFenologica } = require('../services/alertEngineService');

async function resolverCoordenadasLote(loteId) {
  const lote = await Lote.findByPk(loteId, {
    include: [{ model: Finca, as: 'finca' }]
  });
  if (!lote) return { error: { status: 404, message: `Lote ${loteId} no encontrado.` } };

  const latitud = lote.latitud ?? lote.finca?.latitud;
  const longitud = lote.longitud ?? lote.finca?.longitud;

  if (latitud === null || latitud === undefined || longitud === null || longitud === undefined) {
    return {
      error: {
        status: 400,
        message: 'El lote ni su finca asociada tienen coordenadas (latitud/longitud) configuradas.'
      }
    };
  }

  return { lote, latitud: Number(latitud), longitud: Number(longitud) };
}

exports.listarAlertas = async (req, res, next) => {
  try {
    const { lote_id, tipo, severidad, estado, leida } = req.query;
    const where = {};

    if (lote_id) where.lote_id = lote_id;
    if (tipo) where.tipo = tipo;
    if (severidad) where.severidad = severidad;
    if (estado) where.estado = estado;
    if (leida !== undefined) where.leida = leida === 'true';

    const alertas = await Alerta.findAll({
      where,
      include: [{ model: Lote, as: 'lote', attributes: ['id', 'nombre', 'finca_id'] }],
      order: [['fecha_deteccion', 'DESC']]
    });

    res.json({ ok: true, total: alertas.length, data: alertas });
  } catch (error) {
    next(error);
  }
};

exports.resumenNotificaciones = async (req, res, next) => {
  try {
    const { lote_id } = req.query;
    const where = {
      leida: false,
      estado: { [Op.in]: ['activa', 'en_atencion'] }
    };
    if (lote_id) where.lote_id = lote_id;

    const noLeidas = await Alerta.findAll({
      where,
      order: [['fecha_deteccion', 'DESC']]
    });

    const porSeveridad = { critica: 0, alta: 0, media: 0, baja: 0 };
    for (const a of noLeidas) {
      porSeveridad[a.severidad] = (porSeveridad[a.severidad] || 0) + 1;
    }

    res.json({
      ok: true,
      total_no_leidas: noLeidas.length,
      por_severidad: porSeveridad,
      recientes: noLeidas.slice(0, 10)
    });
  } catch (error) {
    next(error);
  }
};

exports.obtenerAlerta = async (req, res, next) => {
  try {
    const alerta = await Alerta.findByPk(req.params.id, {
      include: [{ model: Lote, as: 'lote' }]
    });
    if (!alerta) {
      return res.status(404).json({ ok: false, message: 'Alerta no encontrada.' });
    }
    res.json({ ok: true, data: alerta });
  } catch (error) {
    next(error);
  }
};

exports.crearAlerta = async (req, res, next) => {
  try {
    const { lote_id, tipo, severidad, titulo, descripcion, recomendacion_bpa, categoria_requerimiento, usuario_id } = req.body;
    if (!lote_id || !tipo || !titulo || !descripcion) {
      return res.status(400).json({
        ok: false,
        message: 'Campos requeridos: lote_id, tipo, titulo, descripcion.'
      });
    }

    const lote = await Lote.findByPk(lote_id);
    if (!lote) {
      return res.status(404).json({ ok: false, message: `Lote ${lote_id} no encontrado.` });
    }

    const alerta = await Alerta.create({
      lote_id,
      usuario_id: usuario_id || null,
      tipo,
      severidad: severidad || 'media',
      titulo,
      descripcion,
      recomendacion_bpa: recomendacion_bpa || null,
      categoria_requerimiento: categoria_requerimiento || null,
      origen: 'manual'
    });

    res.status(201).json({ ok: true, data: alerta });
  } catch (error) {
    next(error);
  }
};

exports.marcarComoLeida = async (req, res, next) => {
  try {
    const alerta = await Alerta.findByPk(req.params.id);
    if (!alerta) {
      return res.status(404).json({ ok: false, message: 'Alerta no encontrada.' });
    }

    alerta.leida = true;
    if (alerta.estado === 'activa') {
      alerta.estado = 'leida';
    }
    await alerta.save();

    res.json({ ok: true, message: 'Alerta marcada como leída.', data: alerta });
  } catch (error) {
    next(error);
  }
};

exports.actualizarEstadoAlerta = async (req, res, next) => {
  try {
    const { estado } = req.body;
    const estadosValidos = ['activa', 'leida', 'en_atencion', 'resuelta', 'descartada'];
    if (!estadosValidos.includes(estado)) {
      return res.status(400).json({
        ok: false,
        message: `Estado inválido. Valores permitidos: ${estadosValidos.join(', ')}`
      });
    }

    const alerta = await Alerta.findByPk(req.params.id);
    if (!alerta) {
      return res.status(404).json({ ok: false, message: 'Alerta no encontrada.' });
    }

    alerta.estado = estado;
    if (estado === 'resuelta' || estado === 'descartada') {
      alerta.fecha_resolucion = new Date();
      alerta.leida = true;
    }
    await alerta.save();

    res.json({ ok: true, message: 'Estado de alerta actualizado.', data: alerta });
  } catch (error) {
    next(error);
  }
};

exports.eliminarAlerta = async (req, res, next) => {
  try {
    const alerta = await Alerta.findByPk(req.params.id);
    if (!alerta) {
      return res.status(404).json({ ok: false, message: 'Alerta no encontrada.' });
    }
    await alerta.destroy();
    res.json({ ok: true, message: 'Alerta eliminada correctamente.' });
  } catch (error) {
    next(error);
  }
};

exports.consultarClimaPorLote = async (req, res, next) => {
  try {
    const { loteId } = req.params;
    const dias = req.query.dias || 7;
    const resolved = await resolverCoordenadasLote(loteId);
    if (resolved.error) {
      return res.status(resolved.error.status).json({ ok: false, message: resolved.error.message });
    }

    const clima = await obtenerClimaPorCoordenadas(resolved.latitud, resolved.longitud, dias);
    res.json({
      ok: true,
      lote: { id: resolved.lote.id, nombre: resolved.lote.nombre, finca: resolved.lote.finca?.nombre },
      clima
    });
  } catch (error) {
    if (error instanceof MeteoServiceError) {
      return res.status(error.statusCode).json({ ok: false, message: error.message, details: error.details });
    }
    next(error);
  }
};

exports.consultarClimaPorCoordenadas = async (req, res, next) => {
  try {
    const { lat, lon, dias } = req.query;
    if (!lat || !lon) {
      return res.status(400).json({ ok: false, message: 'Parámetros query requeridos: lat y lon.' });
    }

    const clima = await obtenerClimaPorCoordenadas(lat, lon, dias || 7);
    res.json({ ok: true, clima });
  } catch (error) {
    if (error instanceof MeteoServiceError) {
      return res.status(error.statusCode).json({ ok: false, message: error.message, details: error.details });
    }
    next(error);
  }
};

exports.evaluarAlertasLote = async (req, res, next) => {
  try {
    const { loteId } = req.params;
    const { generar_actividades = true, usuario_id = null } = req.body || {};

    const resolved = await resolverCoordenadasLote(loteId);
    if (resolved.error) {
      return res.status(resolved.error.status).json({ ok: false, message: resolved.error.message });
    }

    const clima = await obtenerClimaPorCoordenadas(resolved.latitud, resolved.longitud, 7);

    const cicloActivo = await CicloCultivo.findOne({
      where: { lote_id: resolved.lote.id, estado: 'activo' },
      include: [{ model: Cultivo, as: 'cultivo' }],
      order: [['fecha_siembra', 'DESC']]
    });

    if (cicloActivo) {
      const etapaInferida = inferirEtapaFenologica(cicloActivo);
      if (etapaInferida && etapaInferida !== cicloActivo.etapa_fenologica_actual) {
        cicloActivo.etapa_fenologica_actual = etapaInferida;
        await cicloActivo.save();
      }
    }

    const resultado = await generarYGuardarAlertas({
      lote: resolved.lote,
      meteoData: clima,
      cicloActivo,
      usuarioId: usuario_id,
      generarActividades: Boolean(generar_actividades)
    });

    res.json({
      ok: true,
      lote: { id: resolved.lote.id, nombre: resolved.lote.nombre },
      etapa_fenologica: cicloActivo ? cicloActivo.etapa_fenologica_actual : null,
      clima_actual: clima.actual,
      desde_cache: clima.desde_cache,
      ...resultado
    });
  } catch (error) {
    if (error instanceof MeteoServiceError) {
      return res.status(error.statusCode).json({ ok: false, message: error.message, details: error.details });
    }
    next(error);
  }
};
