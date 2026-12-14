import { Router } from "express";
import { param } from "express-validator";
import { validarJWT } from "../middlewares/validar-jwt.js";
import { autorizarPermiso } from "../middlewares/autorizar.js";
import { validarCampos } from "../middlewares/validar-campos.js";
import { asyncHandler } from "../helpers/http.js";
import { listarCiclos, obtenerCiclo } from "../controllers/ciclos_cultivo.js";

const router = Router();
router.use(validarJWT);

router.get("/", autorizarPermiso("ciclos:read"), asyncHandler(listarCiclos));
router.get("/:id", autorizarPermiso("ciclos:read"), [param("id").isMongoId()], validarCampos, asyncHandler(obtenerCiclo));

export default router;
