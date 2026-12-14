import { Router } from "express";
import { param } from "express-validator";
import { validarJWT } from "../middlewares/validar-jwt.js";
import { autorizarPermiso } from "../middlewares/autorizar.js";
import { validarCampos } from "../middlewares/validar-campos.js";
import { asyncHandler } from "../helpers/http.js";
import { listarAlertas, resolverAlerta } from "../controllers/alertas.js";

const router = Router();
router.use(validarJWT);

router.get("/", autorizarPermiso("alertas:read"), asyncHandler(listarAlertas));
router.patch("/:id/resolver", autorizarPermiso("alertas:update"), [param("id").isMongoId()], validarCampos, asyncHandler(resolverAlerta));

export default router;
