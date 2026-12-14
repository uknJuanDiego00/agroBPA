import { Router } from "express";
import { validarJWT } from "../middlewares/validar-jwt.js";
import { autorizarPermiso } from "../middlewares/autorizar.js";
import { validarCampos, limpiarCamposPermitidos } from "../middlewares/validar-campos.js";
import { asyncHandler } from "../helpers/http.js";
import {
  estimarSemillas,
  crearSemillero,
  registrarSiembraDirecta,
  listarSemilleros,
  obtenerSemillero,
  registrarGerminacion,
  trasladarSemillero,
  evaluarAlertasTrasplante,
  listarAlertasTrasplante,
  cancelarSemillero,
} from "../controllers/semilleros.js";
import {
  semilleroIdParam,
  estimarSemillasValidation,
  crearSemilleroValidation,
  siembraDirectaValidation,
  registrarGerminacionValidation,
  trasladarSemilleroValidation,
  evaluarAlertasValidation,
  listarSemillerosValidation,
  cancelarSemilleroValidation,
} from "../validations/semilleros.validations.js";

const router = Router();
router.use(validarJWT);

router.post(
  "/estimar",
  autorizarPermiso("semilleros:estimar"),
  limpiarCamposPermitidos([
    "fincaId",
    "loteId",
    "cultivoId",
    "areaM2",
    "tipoPropagacion",
    "tipoMaterial",
    "distanciaEntrePlantasM",
    "distanciaEntreSurcosM",
    "densidadPlantasM2",
    "porcentajeGerminacion",
    "porcentajePerdidaSemillero",
  ]),
  estimarSemillasValidation,
  validarCampos,
  asyncHandler(estimarSemillas)
);

router.post(
  "/siembra-directa",
  autorizarPermiso("ciclos:create"),
  limpiarCamposPermitidos([
    "fincaId",
    "loteId",
    "cultivoId",
    "tipoPropagacion",
    "fechaSiembra",
    "cantidadPlantas",
    "distanciaEntrePlantasM",
    "distanciaEntreSurcosM",
    "densidadPlantasM2",
  ]),
  siembraDirectaValidation,
  validarCampos,
  asyncHandler(registrarSiembraDirecta)
);

router.get("/alertas", autorizarPermiso("semilleros:read"), asyncHandler(listarAlertasTrasplante));

router.post(
  "/alertas/evaluar",
  autorizarPermiso("semilleros:alertas"),
  limpiarCamposPermitidos([
    "fincaId",
    "fechaReferencia",
    "diasAnticipacionPreventiva",
    "diasRetrasoCritico",
  ]),
  evaluarAlertasValidation,
  validarCampos,
  asyncHandler(evaluarAlertasTrasplante)
);

router.post(
  "/",
  autorizarPermiso("semilleros:create"),
  limpiarCamposPermitidos([
    "fincaId",
    "loteDestinoId",
    "cultivoId",
    "codigo",
    "tipoPropagacion",
    "tipoMaterial",
    "cantidadSembrada",
    "fechaSiembra",
    "duracionEstimadaDias",
    "observaciones",
  ]),
  crearSemilleroValidation,
  validarCampos,
  asyncHandler(crearSemillero)
);

router.get(
  "/",
  autorizarPermiso("semilleros:read"),
  listarSemillerosValidation,
  validarCampos,
  asyncHandler(listarSemilleros)
);

router.get(
  "/:id",
  autorizarPermiso("semilleros:read"),
  semilleroIdParam,
  validarCampos,
  asyncHandler(obtenerSemillero)
);

router.post(
  "/:id/germinacion",
  autorizarPermiso("semilleros:germinacion"),
  limpiarCamposPermitidos(["cantidadGerminada", "fecha", "observaciones"]),
  registrarGerminacionValidation,
  validarCampos,
  asyncHandler(registrarGerminacion)
);

router.post(
  "/:id/traslado",
  autorizarPermiso("semilleros:traslado"),
  limpiarCamposPermitidos([
    "loteDestinoId",
    "cicloCultivoId",
    "cantidadTrasladada",
    "fechaTraslado",
    "distanciaEntrePlantasM",
    "distanciaEntreSurcosM",
    "observaciones",
  ]),
  trasladarSemilleroValidation,
  validarCampos,
  asyncHandler(trasladarSemillero)
);

router.patch(
  "/:id/cancelar",
  autorizarPermiso("semilleros:update"),
  limpiarCamposPermitidos(["__v", "motivo"]),
  cancelarSemilleroValidation,
  validarCampos,
  asyncHandler(cancelarSemillero)
);

export default router;
