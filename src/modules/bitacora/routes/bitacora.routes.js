
const express = require("express");
const router = express.Router();

const controller = require("../controllers/bitacoraController");

const verificarToken = require("../middlewares/authMiddleware");

const validarObjectId = require("../middlewares/validarObjectId");

const {
  validarCrearActividad,
  validarCorreccion,
  validarAnulacion
} = require("../middlewares/validarActividad");

// Autenticación obligatoria
router.use(verificarToken);

// Crear actividad
router.post(
  "/",
  validarCrearActividad,
  controller.crearActividad
);

// Consultar actividades
router.get(
  "/",
  controller.obtenerActividades
);

// Consultar historial
router.get(
  "/:id/historial",
  validarObjectId("id"),
  controller.obtenerHistorial
);

// Registrar corrección
router.post(
  "/:id/correcciones",
  validarObjectId("id"),
  validarCorreccion,
  controller.registrarCorreccion
);

// Confirmar actividad
router.patch(
  "/:id/confirmar",
  validarObjectId("id"),
  controller.confirmarActividad
);

// Anular actividad
router.patch(
  "/:id/anular",
  validarObjectId("id"),
  validarAnulacion,
  controller.anularActividad
);

// Actualizar borrador
router.patch(
  "/:id",
  validarObjectId("id"),
  controller.actualizarActividad
);

// Consultar actividad por ID
router.get(
  "/:id",
  validarObjectId("id"),
  controller.obtenerActividadPorId
);

module.exports = router;
