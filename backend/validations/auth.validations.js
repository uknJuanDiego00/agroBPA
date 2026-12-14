import { body } from "express-validator";

export const registerValidation = [
  body("nombre")
    .trim()
    .notEmpty().withMessage("El nombre es obligatorio")
    .isLength({ min: 2, max: 60 }).withMessage("El nombre debe tener entre 2 y 60 caracteres"),
  body("email")
    .trim()
    .notEmpty().withMessage("El email es obligatorio")
    .isEmail().withMessage("Email inválido")
    .normalizeEmail(),
  body("password")
    .isString().withMessage("La contraseña es obligatoria")
    .isLength({ min: 8, max: 128 }).withMessage("La contraseña debe tener al menos 8 caracteres")
    .matches(/[A-Z]/).withMessage("La contraseña debe incluir una mayúscula")
    .matches(/[a-z]/).withMessage("La contraseña debe incluir una minúscula")
    .matches(/[0-9]/).withMessage("La contraseña debe incluir un número"),
  body("rol").optional().isIn(["Productor", "Operario", "Técnico"]).withMessage("Rol inválido"),
];

export const loginValidation = [
  body("email").trim().notEmpty().withMessage("El email es obligatorio").isEmail().withMessage("Email inválido").normalizeEmail(),
  body("password").isString().notEmpty().withMessage("La contraseña es obligatoria"),
];

export const refreshValidation = [
  body("refreshToken").isString().notEmpty().withMessage("refreshToken es obligatorio"),
];
