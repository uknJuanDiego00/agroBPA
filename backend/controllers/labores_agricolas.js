const LaborAgricola = require('../models/labores_agricolas');
const Lote = require('../models/lotes');
const Finca = require('../models/fincas');
const { obtenerClimaPorCoordenadas } = require('../services/meteoService');

exports.listarLabores = async (req, res, next) => {
  try {
    const { lote_id, actividad_id } = req.query;
    const where = {};
    if (lote_id) where.lote_id = lote_id;
    if (actividad_id) where.actividad_id = actividad_id;

    const labores = await LaborAgricola.findAll({
      where,
      include: [{ model: Lote, as: 'lote', attributes: ['id', 'nombre'] }],
      order: [['fecha_ejecucion', 'DESC']]
    });

    res.json({ ok: true, total: labores.length, data: labores });
  } catch (error) {
    next(error);
  }
};

exports.registrarLabor = async (req, res, next) => {
  try {
    const {
      actividad_id,
      lote_id,
      usuario_id,
      tipo_labor,
      insumo_utilizado,
      dosis,
      observaciones,
      cumple_bpa = true,
      adjuntar_clima = true
    } = req.body;

    if (!lote_id || !tipo_labor) {
      return res.status(400).json({ ok: false, message: 'Campos requeridos: lote_id, tipo_labor.' });
    }

    const lote = await Lote.findByPk(lote_id, { include: [{ model: Finca, as: 'finca' }] });
    if (!lote) {
      return res.status(404).json({ ok: false, message: `Lote ${lote_id} no encontrado.` });
    }

    let condicionesClimaticas = null;
    if (adjuntar_clima) {
      const lat = lote.latitud ?? lote.finca?.latitud;
      const lon = lote.longitud ?? lote.finca?.longitud;
      if (lat !== null && lat !== undefined && lon !== null && lon !== undefined) {
        try {
          const clima = await obtenerClimaPorCoordenadas(lat, lon, 1);
          condicionesClimaticas = clima.actual;
        } catch (_) {
          condicionesClimaticas = { advertencia: 'Clima no disponible al registrar la labor.' };
        }
      }
    }

    const labor = await LaborAgricola.create({
      actividad_id: actividad_id || null,
      lote_id,
      usuario_id: usuario_id || null,
      tipo_labor,
      insumo_utilizado: insumo_utilizado || null,
      dosis: dosis || null,
      observaciones: observaciones || null,
      condiciones_climaticas: condicionesClimaticas,
      cumple_bpa: Boolean(cumple_bpa)
    });

    res.status(201).json({ ok: true, data: labor });
  } catch (error) {
    next(error);
  }
};
