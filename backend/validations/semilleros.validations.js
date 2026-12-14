import { body, param, query } from "express-validator";

export const semilleroIdParam = [
  param("id").isMongoId().withMessage("Identificador de semillero inválido"),
];

export const estimarSemillasValidation = [
  body("fincaId").optional().isMongoId().withMessage("fincaId inválido"),
  body("loteId").optional().isMongoId().withMessage("loteId inválido"),
  body("cultivoId").isMongoId().withMessage("cultivoId es obligatorio y debe ser un ObjectId válido"),
  body("areaM2").optional().isFloat({ gt: 0 }).withMessage("areaM2 debe ser mayor a 0"),
  body("tipoPropagacion")
    .isIn(["directa", "trasplante"])
    .withMessage("tipoPropagacion debe ser 'directa' o 'trasplante'"),
  body("tipoMaterial")
    .isIn(["semilla", "plantula"])
    .withMessage("tipoMaterial debe ser 'semilla' o 'plantula'"),
  body("distanciaEntrePlantasM").optional().isFloat({ gt: 0 }).withMessage("distanciaEntrePlantasM debe ser > 0"),
  body("distanciaEntreSurcosM").optional().isFloat({ gt: 0 }).withMessage("distanciaEntreSurcosM debe ser > 0"),
  body("densidadPlantasM2").optional().isFloat({ gt: 0 }).withMessage("densidadPlantasM2 debe ser > 0"),
  body("porcentajeGerminacion").optional().isFloat({ gt: 0, max: 100 }).withMessage("porcentajeGerminacion debe estar entre 1 y 100"),
  body("porcentajePerdidaSemillero").optional().isFloat({ min: 0, lt: 100 }).withMessage("porcentajePerdidaSemillero debe estar entre 0 y 99"),
];

export const crearSemilleroValidation = [
  body("fincaId").isMongoId().withMessage("fincaId es obligatorio y debe ser válido"),
  body("loteDestinoId").optional({ nullable: true }).isMongoId().withMessage("loteDestinoId inválido"),
  body("cultivoId").isMongoId().withMessage("cultivoId es obligatorio y debe ser válido"),
  body("codigo").trim().notEmpty().withMessage("El código del semillero es obligatorio").isLength({ max: 60 }),
  body("tipoPropagacion")
    .optional()
    .isString()
    .withMessage("tipoPropagacion debe ser texto"),
  body("tipoMaterial")
    .isIn(["semilla", "plantula"])
    .withMessage("tipoMaterial debe ser 'semilla' o 'plantula'"),
  body("cantidadSembrada")
    .isInt({ min: 1 })
    .withMessage("cantidadSembrada debe ser un número entero mayor o igual a 1"),
  body("fechaSiembra")
    .isISO8601()
    .withMessage("fechaSiembra es obligatoria en formato ISO 8601"),
  body("duracionEstimadaDias")
    .optional({ nullable: true })
    .isInt({ min: 1 })
    .withMessage("duracionEstimadaDias debe ser un entero >= 1"),
  body("observaciones").optional().isString().isLength({ max: 500 }),
];

export const siembraDirectaValidation = [
  body("fincaId").isMongoId().withMessage("fincaId es obligatorio y debe ser válido"),
  body("loteId").isMongoId().withMessage("loteId es obligatorio y debe ser válido"),
  body("cultivoId").isMongoId().withMessage("cultivoId es obligatorio y debe ser válido"),
  body("tipoPropagacion").optional().isString(),
  body("fechaSiembra").isISO8601().withMessage("fechaSiembra es obligatoria en formato ISO 8601"),
  body("cantidadPlantas").optional().isInt({ min: 1 }),
  body("distanciaEntrePlantasM").optional().isFloat({ gt: 0 }),
  body("distanciaEntreSurcosM").optional().isFloat({ gt: 0 }),
  body("densidadPlantasM2").optional().isFloat({ gt: 0 }),
];

export const registrarGerminacionValidation = [
  ...semilleroIdParam,
  body("cantidadGerminada")
    .isInt({ min: 1 })
    .withMessage("cantidadGerminada debe ser un entero mayor o igual a 1"),
  body("fecha").optional().isISO8601().withMessage("fecha debe ser ISO 8601 válida"),
  body("observaciones").optional().isString().isLength({ max: 400 }),
];

export const trasladarSemilleroValidation = [
  ...semilleroIdParam,
  body("loteDestinoId").isMongoId().withMessage("loteDestinoId es obligatorio y debe ser válido"),
  body("cicloCultivoId").optional({ nullable: true }).isMongoId().withMessage("cicloCultivoId inválido"),
  body("cantidadTrasladada")
    .isInt({ min: 1 })
    .withMessage("cantidadTrasladada debe ser un entero mayor o igual a 1"),
  body("fechaTraslado").optional().isISO8601().withMessage("fechaTraslado debe ser ISO 8601 válida"),
  body("distanciaEntrePlantasM").optional().isFloat({ gt: 0 }),
  body("distanciaEntreSurcosM").optional().isFloat({ gt: 0 }),
  body("observaciones").optional().isString().isLength({ max: 400 }),
];

export const evaluarAlertasValidation = [
  body("fincaId").isMongoId().withMessage("fincaId es obligatorio y debe ser válido"),
  body("fechaReferencia").optional().isISO8601().withMessage("fechaReferencia debe ser ISO 8601 válida"),
  body("diasAnticipacionPreventiva").optional().isInt({ min: 0, max: 60 }),
  body("diasRetrasoCritico").optional().isInt({ min: 0, max: 60 }),
];

export const listarSemillerosValidation = [
  query("fincaId").optional().isMongoId().withMessage("fincaId inválido"),
  query("cultivoId").optional().isMongoId().withMessage("cultivoId inválido"),
  query("estado")
    .optional()
    .isIn(["Activo", "Germinando", "ListoParaTrasplante", "TrasplantadoParcial", "TrasplantadoTotal", "Cancelado"]),
];

export const cancelarSemilleroValidation = [
  ...semilleroIdParam,
  body("__v").exists().withMessage("__v es obligatorio para control de concurrencia").isInt({ min: 0 }),
  body("motivo").optional().isString().isLength({ max: 300 }),
];
