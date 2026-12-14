
const jwt = require("jsonwebtoken");

const verificarToken = (req, res, next) => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        mensaje: "No se proporcionó un token de autenticación"
      });
    }

    const token = authorization.split(" ")[1];

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET no está configurado");

      return res.status(500).json({
        mensaje: "Error en la configuración de autenticación"
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const usuarioId = decoded.id || decoded._id || decoded.sub;

    if (!usuarioId) {
      return res.status(401).json({
        mensaje: "El token no contiene un identificador de usuario"
      });
    }

    req.user = {
      ...decoded,
      _id: usuarioId,
      id: usuarioId
    };

    next();

  } catch (error) {
    if (
      error.name === "TokenExpiredError" ||
      error.name === "JsonWebTokenError"
    ) {
      return res.status(401).json({
        mensaje: "Token inválido o expirado"
      });
    }

    console.error("Error de autenticación:", error);

    return res.status(500).json({
      mensaje: "Error al verificar la autenticación"
    });
  }
};

module.exports = verificarToken;

