const Finca = require('../models/fincas');
const Lote = require('../models/lotes');

exports.listarFincas = async (req, res, next) => {
  try {
    const fincas = await Finca.findAll({
      include: [{ model: Lote, as: 'lotes' }],
      order: [['id', 'ASC']]
    });
    res.json({ ok: true, total: fincas.length, data: fincas });
  } catch (error) {
    next(error);
  }
};

exports.crearFinca = async (req, res, next) => {
  try {
    const { nombre, ubicacion, latitud, longitud, altitud_msnm, usuario_id } = req.body;
    if (!nombre || latitud === undefined || longitud === undefined) {
      return res.status(400).json({
        ok: false,
        message: 'Campos requeridos: nombre, latitud, longitud.'
      });
    }

    const finca = await Finca.create({
      nombre,
      ubicacion: ubicacion || null,
      latitud,
      longitud,
      altitud_msnm: altitud_msnm || null,
      usuario_id: usuario_id || null
    });

    res.status(201).json({ ok: true, data: finca });
  } catch (error) {
    next(error);
  }
};
