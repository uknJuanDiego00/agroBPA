import { validationResult } from "express-validator";

export function validarCampos(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      msg: "Error de validación",
      errores: errors.array().map((e) => ({ campo: e.path, mensaje: e.msg })),
    });
  }
  return next();
}

export function limpiarCamposPermitidos(campos = []) {
  return (req, res, next) => {
    const limpio = {};
    for (const campo of campos) {
      if (req.body && req.body[campo] !== undefined) limpio[campo] = req.body[campo];
    }
    req.body = limpio;
    next();
  };
}
