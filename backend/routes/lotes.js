const express = require('express');
const router = express.Router();
const lotesController = require('../controllers/lotes');

router.get('/', lotesController.listarLotes);
router.post('/', lotesController.crearLote);

module.exports = router;
