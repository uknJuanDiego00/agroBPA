
const mongoose = require("mongoose");

const validarCrearActividad = (req, res, next) => {
  const {
    fincaId,
    loteId,
    cicloId,
    tipoActividad,
    fechaActividad,
    descripcion,
    datos
  } = req.body;

  const errores = [];

  if (!fincaId || !mongoose.isValidObjectId(fincaId)) {
    errores.push("La finca es obligatoria y debe tener un ID válido");
  }

  if (!loteId || !mongoose.isValidObjectId(loteId)) {
    errores.push("El lote es obligatorio y debe tener un ID válido");
  }

  if (
    cicloId !== undefined &&
    cicloId !== null &&
    !mongoose.isValidObjectId(cicloId)
  ) {
    errores.push("El ciclo debe tener un ID válido");
  }

  if (
    typeof tipoActividad !== "string" ||
    !tipoActividad.trim()
  ) {
    errores.push("El tipo de actividad es obligatorio");
  }

  if (
    !fechaActividad ||
    Number.isNaN(new Date(fechaActividad).getTime())
  ) {
    errores.push("La fecha de actividad no es válida");
  }

  if (
    typeof descripcion !== "string" ||
    !descripcion.trim()
  ) {
    errores.push("La descripción es obligatoria");
  }

  if (
    datos !== undefined &&
    (datos === null || typeof datos !== "object" || Array.isArray(datos))
  ) {
    errores.push("Los datos de la actividad deben ser un objeto");
  }

  if (errores.length > 0) {
    return res.status(400).json({
      mensaje: "Error de validación",
      errores
    });
  }

  next();
};


const validarCorreccion = (req, res, next) => {
  const { motivo, valoresCorregidos } = req.body;

  const errores = [];

  if (typeof motivo !== "string" || !motivo.trim()) {
    errores.push("El motivo de la corrección es obligatorio");
  }

  if (
    !valoresCorregidos ||
    typeof valoresCorregidos !== "object" ||
    Array.isArray(valoresCorregidos)
  ) {
    errores.push("Los valores corregidos deben ser un objeto");
  }

  if (errores.length > 0) {
    return res.status(400).json({
      mensaje: "Error de validación",
      errores
    });
  }

  next();
};


const validarAnulacion = (req, res, next) => {
  const { motivo } = req.body;

  if (typeof motivo !== "string" || !motivo.trim()) {
    return res.status(400).json({
      mensaje: "El motivo de anulación es obligatorio"
    });
  }

  next();
};


module.exports = {
  validarCrearActividad,
  validarCorreccion,
  validarAnulacion
};
