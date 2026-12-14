import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { config } from "../config/env.js";

function buildPayload(usuario, type = "access") {
  return {
    uid: String(usuario.id || usuario._id),
    email: usuario.email,
    rol: usuario.rol,
    type,
    jti: crypto.randomUUID(),
  };
}

export function generarAccessToken(usuario) {
  if (!config.jwt.secret) throw new Error("JWT_SECRET no configurado en las variables de entorno");
  return jwt.sign(buildPayload(usuario, "access"), config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });
}

export function generarRefreshToken(usuario) {
  if (!config.jwt.secret) throw new Error("JWT_SECRET no configurado en las variables de entorno");
  return jwt.sign(buildPayload(usuario, "refresh"), config.jwt.secret, {
    expiresIn: config.jwt.refreshExpiresIn,
  });
}

export function generarCredenciales(usuario) {
  return {
    accessToken: generarAccessToken(usuario),
    refreshToken: generarRefreshToken(usuario),
    tokenType: "Bearer",
    expiresIn: config.jwt.expiresIn,
  };
}

// Compatibilidad con helper previo
export const generarJWT = (usuario) => generarAccessToken(usuario);

export function verificarToken(token) {
  if (!config.jwt.secret) throw new Error("JWT_SECRET no configurado en las variables de entorno");
  return jwt.verify(token, config.jwt.secret);
}

export function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}
