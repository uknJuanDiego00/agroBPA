import { Router } from "express";
import { body, param } from "express-validator";
import { validarJWT } from "../middlewares/validar-jwt.js";
import { autorizarPermiso } from "../middlewares/autorizar.js";
import { validarCampos } from "../middlewares/validar-campos.js";
import { asyncHandler } from "../helpers/http.js";
import { crearLote, listarLotes, obtenerLote, actualizarLote } from "../controllers/lotes.js";

const router = Router();
router.use(validarJWT);

router.post(
  "/",
  autorizarPermiso("lotes:create"),
  [
    body("fincaId").isMongoId(),
    body("codigo").trim().notEmpty(),
    body("nombre").trim().notEmpty(),
    body("areaM2").isFloat({ gt: 0 }),
  ],
  validarCampos,
  asyncHandler(crearLote)
);
router.get("/", autorizarPermiso("lotes:read"), asyncHandler(listarLotes));
router.get("/:id", autorizarPermiso("lotes:read"), [param("id").isMongoId()], validarCampos, asyncHandler(obtenerLote));
router.put(
  "/:id",
  autorizarPermiso("lotes:update"),
  [param("id").isMongoId(), body("__v").exists().isInt({ min: 0 })],
  validarCampos,
  asyncHandler(actualizarLote)
);

export default router;
