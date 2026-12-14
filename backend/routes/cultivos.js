import { Router } from "express";
import { body, param } from "express-validator";
import { validarJWT } from "../middlewares/validar-jwt.js";
import { autorizarPermiso } from "../middlewares/autorizar.js";
import { validarCampos } from "../middlewares/validar-campos.js";
import { asyncHandler } from "../helpers/http.js";
import { crearCultivo, listarCultivos, obtenerCultivo, actualizarCultivo } from "../controllers/cultivos.js";

const router = Router();
router.use(validarJWT);

router.post(
  "/",
  autorizarPermiso("cultivos:create"),
  [
    body("nombreComun").trim().notEmpty(),
    body("distanciaEntrePlantasM").optional().isFloat({ gt: 0 }),
    body("distanciaEntreSurcosM").optional().isFloat({ gt: 0 }),
    body("porcentajeGerminacion").optional().isFloat({ gt: 0, max: 100 }),
    body("porcentajePerdidaSemillero").optional().isFloat({ min: 0, lt: 100 }),
    body("semillasPorGramo").optional().isFloat({ gt: 0 }),
    body("pesoMilSemillasG").optional().isFloat({ gt: 0 }),
    body("diasSemilleroMin").optional().isInt({ min: 1 }),
    body("diasSemilleroMax").optional().isInt({ min: 1 }),
    body("diasSemilleroPromedio").optional().isInt({ min: 1 }),
  ],
  validarCampos,
  asyncHandler(crearCultivo)
);
router.get("/", autorizarPermiso("cultivos:read"), asyncHandler(listarCultivos));
router.get("/:id", autorizarPermiso("cultivos:read"), [param("id").isMongoId()], validarCampos, asyncHandler(obtenerCultivo));
router.put(
  "/:id",
  autorizarPermiso("cultivos:update"),
  [param("id").isMongoId(), body("__v").exists().isInt({ min: 0 })],
  validarCampos,
  asyncHandler(actualizarCultivo)
);

export default router;
