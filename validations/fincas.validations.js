import { body, param } from "express-validator";

export const fincaIdParam = [param("id").isMongoId().withMessage("ID de finca inválido")];

export const crearFincaValidation = [
  body("nombre").trim().notEmpty().withMessage("El nombre es obligatorio").isLength({ max: 100 }),
  body("ubicacion").isObject().withMessage("La ubicación es obligatoria"),
  body("ubicacion.departamento").trim().notEmpty().withMessage("El departamento es obligatorio"),
  body("ubicacion.municipio").trim().notEmpty().withMessage("El municipio es obligatorio"),
  body("areaTotalM2").isFloat({ gt: 0 }).withMessage("El área total debe ser mayor a 0"),
  body("codigoIca").optional().isString(),
  body("estado").optional().isBoolean(),
];

export const actualizarFincaValidation = [
  ...fincaIdParam,
  body("__v").exists().withMessage("__v es obligatorio para control de concurrencia").isInt({ min: 0 }).withMessage("__v inválido"),
  body("nombre").optional().trim().notEmpty().isLength({ max: 100 }),
  body("ubicacion").optional().isObject(),
  body("areaTotalM2").optional().isFloat({ gt: 0 }),
  body("codigoIca").optional().isString(),
  body("estado").optional().isBoolean(),
];
