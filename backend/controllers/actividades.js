const { Op } = require('sequelize');
const Actividad = require('../models/actividades');
const Lote = require('../models/lotes');
const Finca = require('../models/fincas');
const LaborAgricola = require('../models/labores_agricolas');
const { obtenerClimaPorCoordenadas } = require('../services/meteoService');

exports.listarActividades = async (req, res, next) => {
  try {
    const { lote_id, estado, tipo_actividad, fecha_desde, fecha_hasta } = req.query;
    const where = {};

    if (lote_id) where.lote_id = lote_id;
    if (estado) where.estado = estado;
    if (tipo_actividad) where.tipo_actividad = tipo_actividad;
    if (fecha_desde || fecha_hasta) {
      where.fecha_programada = {};
      if (fecha_desde) where.fecha_programada[Op.gte] = new Date(fecha_desde);
      if (fecha_hasta) where.fecha_programada[Op.lte] = new Date(fecha_hasta);
    }

    const actividades = await Actividad.findAll({
      where,
      include: [{ model: Lote, as: 'lote', attributes: ['id', 'nombre', 'finca_id'] }],
      order: [['fecha_programada', 'ASC']]
    });

    res.json({ ok: true, total: actividades.length, data: actividades });
  } catch (error) {
    next(error);
  }
};

exports.obtenerActividad = async (req, res, next) => {
  try {
    const actividad = await Actividad.findByPk(req.params.id, {
      include: [
        { model: Lote, as: 'lote' },
        { model: LaborAgricola, as: 'labores' }
      ]
    });
    if (!actividad) {
      return res.status(404).json({ ok: false, message: 'Actividad no encontrada.' });
    }
    res.json({ ok: true, data: actividad });
  } catch (error) {
    next(error);
  }
};

exports.crearActividad = async (req, res, next) => {
  try {
    const {
      lote_id,
      ciclo_cultivo_id,
      usuario_id,
      alerta_id,
      titulo,
      descripcion,
      tipo_actividad,
      fecha_programada,
      fecha_fin_programada,
      prioridad,
      verificar_clima = false
    } = req.body;

    if (!lote_id || !titulo || !fecha_programada) {
      return res.status(400).json({
        ok: false,
        message: 'Campos requeridos: lote_id, titulo, fecha_programada.'
      });
    }

    const lote = await Lote.findByPk(lote_id, {
      include: [{ model: Finca, as: 'finca' }]
    });
    if (!lote) {
      return res.status(404).json({ ok: false, message: `Lote ${lote_id} no encontrado.` });
    }

    let estadoInicial = 'pendiente';
    let ventanaClimatica = null;
    let advertenciaClima = null;

    if (verificar_clima) {
      const lat = lote.latitud ?? lote.finca?.latitud;
      const lon = lote.longitud ?? lote.finca?.longitud;
      if (lat !== null && lat !== undefined && lon !== null && lon !== undefined) {
        try {
          const clima = await obtenerClimaPorCoordenadas(lat, lon, 3);
          ventanaClimatica = clima.actual;
          if (
            tipo_actividad === 'fumigacion' &&
            ((clima.actual.viento_kmh ?? 0) > 15 || (clima.actual.precipitacion_mm ?? 0) > 0.5)
          ) {
            estadoInicial = 'bloqueada_clima';
            advertenciaClima = 'Actividad marcada como bloqueada_clima por viento fuerte o lluvia activa (RQF60).';
          }
        } catch (err) {
          advertenciaClima = 'No se pudo validar clima externo al programar; actividad creada en estado pendiente.';
        }
      }
    }

    const actividad = await Actividad.create({
      lote_id,
      ciclo_cultivo_id: ciclo_cultivo_id || null,
      usuario_id: usuario_id || null,
      alerta_id: alerta_id || null,
      titulo,
      descripcion: descripcion || null,
      tipo_actividad: tipo_actividad || 'monitoreo_preventivo',
      fecha_programada,
      fecha_fin_programada: fecha_fin_programada || null,
      prioridad: prioridad || 'media',
      estado: estadoInicial,
      asistida_por_clima: Boolean(verificar_clima),
      ventana_climatica_optima: ventanaClimatica
    });

    res.status(201).json({
      ok: true,
      advertencia: advertenciaClima,
      data: actividad
    });
  } catch (error) {
    next(error);
  }
};

exports.actualizarActividad = async (req, res, next) => {
  try {
    const actividad = await Actividad.findByPk(req.params.id);
    if (!actividad) {
      return res.status(404).json({ ok: false, message: 'Actividad no encontrada.' });
    }

    const camposActualizables = [
      'titulo',
      'descripcion',
      'tipo_actividad',
      'fecha_programada',
      'fecha_fin_programada',
      'prioridad',
      'estado',
      'usuario_id'
    ];

    for (const campo of camposActualizables) {
      if (req.body[campo] !== undefined) {
        actividad[campo] = req.body[campo];
      }
    }

    await actividad.save();
    res.json({ ok: true, message: 'Actividad actualizada.', data: actividad });
  } catch (error) {
    next(error);
  }
};

exports.reprogramarActividad = async (req, res, next) => {
  try {
    const { nueva_fecha, motivo_reprogramacion } = req.body;
    if (!nueva_fecha) {
      return res.status(400).json({ ok: false, message: 'El campo nueva_fecha es obligatorio.' });
    }

    const actividad = await Actividad.findByPk(req.params.id);
    if (!actividad) {
      return res.status(404).json({ ok: false, message: 'Actividad no encontrada.' });
    }

    actividad.fecha_reprogramada = nueva_fecha;
    actividad.fecha_programada = nueva_fecha;
    actividad.motivo_reprogramacion = motivo_reprogramacion || 'Reprogramada desde calendario agrícola';
    actividad.estado = 'reprogramada';
    await actividad.save();

    res.json({ ok: true, message: 'Actividad reprogramada correctamente.', data: actividad });
  } catch (error) {
    next(error);
  }
};

exports.completarActividad = async (req, res, next) => {
  try {
    const actividad = await Actividad.findByPk(req.params.id);
    if (!actividad) {
      return res.status(404).json({ ok: false, message: 'Actividad no encontrada.' });
    }

    actividad.estado = 'completada';
    await actividad.save();

    let laborRegistrada = null;
    if (req.body?.registrar_labor !== false) {
      laborRegistrada = await LaborAgricola.create({
        actividad_id: actividad.id,
        lote_id: actividad.lote_id,
        usuario_id: req.body?.usuario_id || actividad.usuario_id,
        tipo_labor: actividad.tipo_actividad,
        insumo_utilizado: req.body?.insumo_utilizado || null,
        dosis: req.body?.dosis || null,
        observaciones: req.body?.observaciones || `Ejecución de actividad: ${actividad.titulo}`,
        cumple_bpa: req.body?.cumple_bpa !== undefined ? req.body.cumple_bpa : true
      });
    }

    res.json({
      ok: true,
      message: 'Actividad marcada como completada.',
      data: actividad,
      labor_registrada: laborRegistrada
    });
  } catch (error) {
    next(error);
  }
};

exports.eliminarActividad = async (req, res, next) => {
  try {
    const actividad = await Actividad.findByPk(req.params.id);
    if (!actividad) {
      return res.status(404).json({ ok: false, message: 'Actividad no encontrada.' });
    }
    await actividad.destroy();
    res.json({ ok: true, message: 'Actividad eliminada correctamente.' });
  } catch (error) {
    next(error);
  }
};
