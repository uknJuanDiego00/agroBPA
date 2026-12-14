const express = require('express');
const router = express.Router();
const alertasController = require('../controllers/alertas');

// Consultas meteorológicas (Open-Meteo)
router.get('/clima/coordenadas', alertasController.consultarClimaPorCoordenadas);
router.get('/clima/lote/:loteId', alertasController.consultarClimaPorLote);

// Motor de evaluación y generación automática de alertas
router.post('/evaluar-lote/:loteId', alertasController.evaluarAlertasLote);

// Resumen de notificaciones no leídas (RQF23-a/b)
router.get('/no-leidas/resumen', alertasController.resumenNotificaciones);

// CRUD y gestión de alertas fitosanitarias/fenológicas
router.get('/', alertasController.listarAlertas);
router.get('/:id', alertasController.obtenerAlerta);
router.post('/', alertasController.crearAlerta);
router.patch('/:id/leer', alertasController.marcarComoLeida);
router.patch('/:id/estado', alertasController.actualizarEstadoAlerta);
router.delete('/:id', alertasController.eliminarAlerta);

module.exports = router;
