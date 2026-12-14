const express = require('express');
const router = express.Router();
const fincasController = require('../controllers/fincas');

router.get('/', fincasController.listarFincas);
router.post('/', fincasController.crearFinca);

module.exports = router;
