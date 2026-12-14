import { Router } from "express";
import { registrar, login, logout, perfil, refresh } from "../controllers/auth.js";
import { registerValidation, loginValidation, refreshValidation } from "../validations/auth.validations.js";
import { validarCampos, limpiarCamposPermitidos } from "../middlewares/validar-campos.js";
import { validarJWT } from "../middlewares/validar-jwt.js";
import { rateLimitLogin } from "../middlewares/rate-limit-login.js";
import { asyncHandler } from "../helpers/http.js";

const router = Router();

router.post(
  "/register",
  limpiarCamposPermitidos(["nombre", "email", "password", "rol"]),
  registerValidation,
  validarCampos,
  asyncHandler(registrar)
);
router.post(
  "/login",
  rateLimitLogin,
  limpiarCamposPermitidos(["email", "password"]),
  loginValidation,
  validarCampos,
  asyncHandler(login)
);
router.post(
  "/refresh",
  limpiarCamposPermitidos(["refreshToken"]),
  refreshValidation,
  validarCampos,
  asyncHandler(refresh)
);
router.post("/logout", validarJWT, limpiarCamposPermitidos(["refreshToken"]), asyncHandler(logout));
router.get("/me", validarJWT, asyncHandler(perfil));

export default router;
