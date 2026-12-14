
const mongoose = require("mongoose");

const validarObjectId = (parametro = "id") => {
  return (req, res, next) => {
    const valor = req.params[parametro];

    if (!valor || !mongoose.isValidObjectId(valor)) {
      return res.status(400).json({
        mensaje: `El identificador ${parametro} no es válido`
      });
    }

    next();
  };
};

module.exports = validarObjectId;
