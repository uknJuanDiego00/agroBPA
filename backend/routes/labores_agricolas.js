const express = require('express');
const router = express.Router();
const laboresController = require('../controllers/labores_agricolas');

router.get('/', laboresController.listarLabores);
router.post('/', laboresController.registrarLabor);

module.exports = router;
