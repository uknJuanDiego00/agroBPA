import { Router } from "express";
import { body } from "express-validator";
import { validarJWT } from "../middlewares/validar-jwt.js";
import { autorizarPermiso } from "../middlewares/autorizar.js";
import { validarCampos } from "../middlewares/validar-campos.js";
import { asyncHandler } from "../helpers/http.js";
import { actualizarPerfil } from "../controllers/usuarios.controller.js";

const router = Router();
router.use(validarJWT);

router.patch("/me",
  autorizarPermiso("usuarios:update:self"),
  [body("__v").exists().isInt({ min: 0 }), body("nombre").optional().trim().isLength({ min: 2, max: 60 }), body("email").optional().isEmail().normalizeEmail(),
   body("rol").not().exists().withMessage("No puede modificar el rol"),
   body("fincas").not().exists().withMessage("No puede modificar fincas"),
   body("estado").not().exists().withMessage("No puede modificar estado"),
   body("password").not().exists().withMessage("No puede modificar contraseña por esta ruta")],
  validarCampos,
  asyncHandler(actualizarPerfil)
);

export default router;
