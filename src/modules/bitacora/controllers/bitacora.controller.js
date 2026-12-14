
const mongoose = require("mongoose");

const BitacoraActividad = require("../models/bitacoraActividad.js");
const BitacoraCorreccion = require("../models/bitacoraCorreccion.js");
const AuditoriaEvento = require("../models/auditoriaEvento.js");

const obtenerUsuarioId = (req) =>
  req.user?._id || req.user?.id;

// Registrar una actividad
exports.crearActividad = async (req, res) => {
  try {
    const usuarioId = obtenerUsuarioId(req);

    if (!usuarioId) {
      return res.status(401).json({
        mensaje: "Usuario no autenticado"
      });
    }

    const {
      fincaId,
      loteId,
      cicloId,
      tipoActividad,
      fechaActividad,
      descripcion,
      datos
    } = req.body;

    if (
      !fincaId ||
      !loteId ||
      !tipoActividad ||
      !fechaActividad ||
      !descripcion
    ) {
      return res.status(400).json({
        mensaje: "Faltan campos obligatorios"
      });
    }

    const ids = [fincaId, loteId];

    if (cicloId) ids.push(cicloId);

    if (ids.some(id => !mongoose.isValidObjectId(id))) {
      return res.status(400).json({
        mensaje: "Una o más referencias no son válidas"
      });
    }

    const fecha = new Date(fechaActividad);

    if (Number.isNaN(fecha.getTime())) {
      return res.status(400).json({
        mensaje: "La fecha de actividad no es válida"
      });
    }

    const idempotencyKey =
      req.get("Idempotency-Key") || null;

    // Si la petición ya fue procesada, devolver el registro existente.
    if (idempotencyKey) {
      const existente = await BitacoraActividad.findOne({
        usuarioId,
        idempotencyKey
      });

      if (existente) {
        return res.status(200).json({
          mensaje: "La actividad ya había sido registrada",
          actividad: existente
        });
      }
    }

    // IMPORTANTE:
    // Antes de guardar, integrar aquí la validación de permisos
    // sobre la finca y el lote, y comprobar que el lote pertenece
    // a la finca indicada.

    const actividad = await BitacoraActividad.create({
      usuarioId,
      creadoPor: usuarioId,
      fincaId,
      loteId,
      cicloId: cicloId || null,
      tipoActividad,
      fechaActividad: fecha,
      descripcion,
      datos: datos || {},
      estado: "borrador",
      idempotencyKey
    });

    await AuditoriaEvento.create({
      actorId: usuarioId,
      accion: "CREAR",
      entidad: "BitacoraActividad",
      entidadId: actividad._id,
      descripcion: "Creación de actividad agrícola"
    });

    return res.status(201).json({
      mensaje: "Actividad registrada correctamente",
      actividad
    });

  } catch (error) {
    if (error.code === 11000) {
      const actividad = await BitacoraActividad.findOne({
        usuarioId: obtenerUsuarioId(req),
        idempotencyKey: req.get("Idempotency-Key")
      });

      if (actividad) {
        return res.status(200).json({
          mensaje: "La actividad ya había sido registrada",
          actividad
        });
      }
    }

    console.error("Error creando actividad:", error);

    return res.status(500).json({
      mensaje: "Error al registrar la actividad"
    });
  }
};


// Consultar actividades con filtros y paginación
exports.obtenerActividades = async (req, res) => {
  try {
    const {
      fincaId,
      loteId,
      cicloId,
      estado,
      tipoActividad,
      desde,
      hasta,
      pagina = 1,
      limite = 10
    } = req.query;

    const usuarioId = obtenerUsuarioId(req);

    const filtros = { usuarioId };

    if (fincaId) filtros.fincaId = fincaId;
    if (loteId) filtros.loteId = loteId;
    if (cicloId) filtros.cicloId = cicloId;
    if (estado) filtros.estado = estado;
    if (tipoActividad) filtros.tipoActividad = tipoActividad;

    if (desde || hasta) {
      filtros.fechaActividad = {};

      if (desde) filtros.fechaActividad.$gte = new Date(desde);
      if (hasta) filtros.fechaActividad.$lte = new Date(hasta);
    }

    const numeroPagina = Math.max(1, Number(pagina) || 1);
    const cantidad = Math.min(100, Math.max(1, Number(limite) || 10));
    const salto = (numeroPagina - 1) * cantidad;

    const [actividades, total] = await Promise.all([
      BitacoraActividad.find(filtros)
        .sort({ fechaActividad: -1 })
        .skip(salto)
        .limit(cantidad)
        .lean(),

      BitacoraActividad.countDocuments(filtros)
    ]);

    return res.status(200).json({
      total,
      pagina: numeroPagina,
      limite: cantidad,
      totalPaginas: Math.ceil(total / cantidad),
      actividades
    });

  } catch (error) {
    console.error("Error consultando actividades:", error);

    return res.status(500).json({
      mensaje: "Error al consultar las actividades"
    });
  }
};


// Consultar una actividad por ID
exports.obtenerActividadPorId = async (req, res) => {
  try {
    const usuarioId = obtenerUsuarioId(req);
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        mensaje: "ID de actividad inválido"
      });
    }

    const actividad = await BitacoraActividad.findOne({
      _id: id,
      usuarioId
    });

    if (!actividad) {
      return res.status(404).json({
        mensaje: "Actividad no encontrada"
      });
    }

    return res.status(200).json({ actividad });

  } catch (error) {
    console.error("Error obteniendo actividad:", error);

    return res.status(500).json({
      mensaje: "Error al consultar la actividad"
    });
  }
};


// Actualizar únicamente actividades en borrador
exports.actualizarActividad = async (req, res) => {
  try {
    const usuarioId = obtenerUsuarioId(req);
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        mensaje: "ID de actividad inválido"
      });
    }

    const actividad = await BitacoraActividad.findOne({
      _id: id,
      usuarioId
    });

    if (!actividad) {
      return res.status(404).json({
        mensaje: "Actividad no encontrada"
      });
    }

    if (actividad.estado !== "borrador") {
      return res.status(409).json({
        mensaje: "Solo se pueden modificar actividades en borrador"
      });
    }

    const camposPermitidos = [
      "tipoActividad",
      "fechaActividad",
      "descripcion",
      "datos"
    ];

    camposPermitidos.forEach(campo => {
      if (req.body[campo] !== undefined) {
        actividad[campo] = req.body[campo];
      }
    });

    await actividad.save();

    await AuditoriaEvento.create({
      actorId: usuarioId,
      accion: "ACTUALIZAR",
      entidad: "BitacoraActividad",
      entidadId: actividad._id,
      descripcion: "Actualización de actividad en borrador"
    });

    return res.status(200).json({
      mensaje: "Actividad actualizada correctamente",
      actividad
    });

  } catch (error) {
    console.error("Error actualizando actividad:", error);

    return res.status(500).json({
      mensaje: "Error al actualizar la actividad"
    });
  }
};


// Confirmar una actividad
exports.confirmarActividad = async (req, res) => {
  try {
    const usuarioId = obtenerUsuarioId(req);
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        mensaje: "ID de actividad inválido"
      });
    }

    const actividad = await BitacoraActividad.findOne({
      _id: id,
      usuarioId
    });

    if (!actividad) {
      return res.status(404).json({
        mensaje: "Actividad no encontrada"
      });
    }

    if (actividad.estado !== "borrador") {
      return res.status(409).json({
        mensaje: "La actividad no está disponible para confirmar"
      });
    }

    // Aquí se deben ejecutar las validaciones completas
    // de catálogos, unidades, rangos y campos requeridos.

    actividad.estado = "confirmada";
    actividad.confirmadoPor = usuarioId;
    actividad.fechaConfirmacion = new Date();

    await actividad.save();

    await AuditoriaEvento.create({
      actorId: usuarioId,
      accion: "CONFIRMAR",
      entidad: "BitacoraActividad",
      entidadId: actividad._id,
      descripcion: "Confirmación de actividad agrícola"
    });

    return res.status(200).json({
      mensaje: "Actividad confirmada correctamente",
      actividad
    });

  } catch (error) {
    console.error("Error confirmando actividad:", error);

    return res.status(500).json({
      mensaje: "Error al confirmar la actividad"
    });
  }
};


// Registrar una corrección sin sobrescribir el registro original
exports.registrarCorreccion = async (req, res) => {
  try {
    const usuarioId = obtenerUsuarioId(req);
    const { id } = req.params;
    const { motivo, valoresCorregidos } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        mensaje: "ID de actividad inválido"
      });
    }

    if (!motivo || !valoresCorregidos ||
        typeof valoresCorregidos !== "object" ||
        Array.isArray(valoresCorregidos)) {
      return res.status(400).json({
        mensaje: "El motivo y los valores corregidos son obligatorios"
      });
    }

    const actividad = await BitacoraActividad.findOne({
      _id: id,
      usuarioId
    });

    if (!actividad) {
      return res.status(404).json({
        mensaje: "Actividad no encontrada"
      });
    }

    if (actividad.estado !== "confirmada") {
      return res.status(409).json({
        mensaje: "Solo se pueden corregir actividades confirmadas"
      });
    }

    const valoresAnteriores = {
      tipoActividad: actividad.tipoActividad,
      fechaActividad: actividad.fechaActividad,
      descripcion: actividad.descripcion,
      datos: actividad.datos
    };

    const correccion = await BitacoraCorreccion.create({
      actividadId: actividad._id,
      usuarioId,
      motivo,
      valoresAnteriores,
      valoresCorregidos
    });

    await AuditoriaEvento.create({
      actorId: usuarioId,
      accion: "CORREGIR",
      entidad: "BitacoraActividad",
      entidadId: actividad._id,
      descripcion: "Corrección registrada para actividad agrícola",
      metadata: {
        correccionId: correccion._id
      }
    });

    return res.status(201).json({
      mensaje: "Corrección registrada correctamente",
      correccion
    });

  } catch (error) {
    console.error("Error registrando corrección:", error);

    return res.status(500).json({
      mensaje: "Error al registrar la corrección"
    });
  }
};


// Anular una actividad
exports.anularActividad = async (req, res) => {
  try {
    const usuarioId = obtenerUsuarioId(req);
    const { id } = req.params;
    const { motivo } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        mensaje: "ID de actividad inválido"
      });
    }

    if (!motivo || !motivo.trim()) {
      return res.status(400).json({
        mensaje: "Debe indicar el motivo de anulación"
      });
    }

    const actividad = await BitacoraActividad.findOne({
      _id: id,
      usuarioId
    });

    if (!actividad) {
      return res.status(404).json({
        mensaje: "Actividad no encontrada"
      });
    }

    if (actividad.estado === "anulada") {
      return res.status(409).json({
        mensaje: "La actividad ya está anulada"
      });
    }

    actividad.estado = "anulada";
    await actividad.save();

    await AuditoriaEvento.create({
      actorId: usuarioId,
      accion: "ANULAR",
      entidad: "BitacoraActividad",
      entidadId: actividad._id,
      descripcion: motivo
    });

    return res.status(200).json({
      mensaje: "Actividad anulada correctamente",
      actividad
    });

  } catch (error) {
    console.error("Error anulando actividad:", error);

    return res.status(500).json({
      mensaje: "Error al anular la actividad"
    });
  }
};


// Consultar historial de actividad
exports.obtenerHistorial = async (req, res) => {
  try {
    const usuarioId = obtenerUsuarioId(req);
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        mensaje: "ID de actividad inválido"
      });
    }

    const actividad = await BitacoraActividad.findOne({
      _id: id,
      usuarioId
    });

    if (!actividad) {
      return res.status(404).json({
        mensaje: "Actividad no encontrada"
      });
    }

    const [correcciones, eventos] = await Promise.all([
      BitacoraCorreccion.find({
        actividadId: id
      }).sort({ fechaCorreccion: -1 }),

      AuditoriaEvento.find({
        entidad: "BitacoraActividad",
        entidadId: id
      }).sort({ fechaEvento: -1 })
    ]);

    return res.status(200).json({
      actividad,
      correcciones,
      eventos
    });

  } catch (error) {
    console.error("Error consultando historial:", error);

    return res.status(500).json({
      mensaje: "Error al consultar el historial"
    });
  }
};
