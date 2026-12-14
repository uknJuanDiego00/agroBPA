const express = require('express');
const router = express.Router();
const actividadesController = require('../controllers/actividades');

router.get('/', actividadesController.listarActividades);
router.get('/:id', actividadesController.obtenerActividad);
router.post('/', actividadesController.crearActividad);
router.put('/:id', actividadesController.actualizarActividad);
router.patch('/:id/reprogramar', actividadesController.reprogramarActividad);
router.patch('/:id/completar', actividadesController.completarActividad);
router.delete('/:id', actividadesController.eliminarActividad);

module.exports = router;
