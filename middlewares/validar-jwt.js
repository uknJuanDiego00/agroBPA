import Usuario from "../models/usuarios.js";
import { verificarToken } from "../helpers/generar-jwt.js";
import { registrarAuditoria } from "../services/auditoria.service.js";

export async function validarJWT(req, res, next) {
  try {
    const auth = req.header("Authorization") || "";
    const [scheme, token] = auth.split(" ");
    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ msg: "Autenticación requerida" });
    }

    let payload;
    try {
      payload = verificarToken(token);
    } catch (error) {
      const msg = error.name === "TokenExpiredError" ? "Token expirado" : "Token inválido";
      return res.status(401).json({ msg });
    }

    if (payload.type !== "access") {
      return res.status(401).json({ msg: "Token inválido" });
    }

    const usuario = await Usuario.findById(payload.uid);
    if (!usuario || !usuario.estado) {
      return res.status(401).json({ msg: "Autenticación inválida" });
    }

    if (usuario.estaTokenRevocado(token)) {
      await registrarAuditoria(req, {
        usuarioId: usuario._id,
        email: usuario.email,
        accion: "TOKEN_REVOCADO",
        recurso: req.originalUrl,
        detalles: { motivo: "token_revocado" },
      });
      return res.status(401).json({ msg: "Token revocado" });
    }

    req.usuario = usuario;
    req.auth = payload;
    req.token = token;
    return next();
  } catch (error) {
    return next(error);
  }
}
