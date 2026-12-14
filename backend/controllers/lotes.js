const Lote = require('../models/lotes');
const Finca = require('../models/fincas');
const CicloCultivo = require('../models/ciclos_cultivo');
const Cultivo = require('../models/cultivos');

exports.listarLotes = async (req, res, next) => {
  try {
    const { finca_id } = req.query;
    const where = finca_id ? { finca_id } : {};
    const lotes = await Lote.findAll({
      where,
      include: [
        { model: Finca, as: 'finca' },
        {
          model: CicloCultivo,
          as: 'ciclos',
          include: [{ model: Cultivo, as: 'cultivo' }]
        }
      ],
      order: [['id', 'ASC']]
    });
    res.json({ ok: true, total: lotes.length, data: lotes });
  } catch (error) {
    next(error);
  }
};

exports.crearLote = async (req, res, next) => {
  try {
    const { nombre, area_hectareas, latitud, longitud, tipo_suelo, finca_id } = req.body;
    if (!nombre || !finca_id) {
      return res.status(400).json({ ok: false, message: 'Campos requeridos: nombre, finca_id.' });
    }

    const finca = await Finca.findByPk(finca_id);
    if (!finca) {
      return res.status(404).json({ ok: false, message: `Finca ${finca_id} no encontrada.` });
    }

    const lote = await Lote.create({
      nombre,
      area_hectareas: area_hectareas || 1.0,
      latitud: latitud ?? null,
      longitud: longitud ?? null,
      tipo_suelo: tipo_suelo || null,
      finca_id
    });

    res.status(201).json({ ok: true, data: lote });
  } catch (error) {
    next(error);
  }
};
