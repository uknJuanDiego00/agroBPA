import { Router } from "express";
import { validarJWT } from "../middlewares/validar-jwt.js";
import { autorizarPermiso } from "../middlewares/autorizar.js";
import { validarCampos } from "../middlewares/validar-campos.js";
import { asyncHandler } from "../helpers/http.js";
import { crearFinca, listarFincas, obtenerFinca, actualizarFinca, eliminarFinca } from "../controllers/fincas.controller.js";
import { crearFincaValidation, actualizarFincaValidation, fincaIdParam } from "../validations/fincas.validations.js";

const router = Router();
router.use(validarJWT);

router.post("/", autorizarPermiso("fincas:create"), crearFincaValidation, validarCampos, asyncHandler(crearFinca));
router.get("/", autorizarPermiso("fincas:read"), asyncHandler(listarFincas));
router.get("/:id", autorizarPermiso("fincas:read"), fincaIdParam, validarCampos, asyncHandler(obtenerFinca));
router.put("/:id", autorizarPermiso("fincas:update"), actualizarFincaValidation, validarCampos, asyncHandler(actualizarFinca));
router.delete("/:id", autorizarPermiso("fincas:delete"), fincaIdParam, validarCampos, asyncHandler(eliminarFinca));

export default router;
