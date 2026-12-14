import Usuario, { ROLES } from "../models/usuarios.js";
import { generarCredenciales, generarAccessToken, verificarToken, hashToken } from "../helpers/generar-jwt.js";
import { registrarAuditoria } from "../services/auditoria.service.js";
import { config } from "../config/env.js";
import { registrarIntentoFallido, limpiarIntentos } from "../middlewares/rate-limit-login.js";

const MENSAJE_CREDENCIALES = "Credenciales inválidas";

function usuarioPublico(usuario) {
  return usuario.toJSON();
}

export async function registrar(req, res) {
  const { nombre, email, password, rol } = req.body;

  const existente = await Usuario.findOne({ email: String(email).toLowerCase().trim() }).lean();
  if (existente) {
    return res.status(409).json({ msg: "Ya existe un usuario registrado con ese correo electrónico" });
  }

  const rolSolicitado = rol || "Productor";
  // Registro público: no permitir autoasignación de roles privilegiados no definidos/aprobados.
  if (!["Productor", "Operario"].includes(rolSolicitado)) {
    return res.status(403).json({ msg: "No está autorizado para registrarse con el rol solicitado" });
  }

  const usuario = new Usuario({
    nombre,
    email,
    password,
    rol: rolSolicitado,
    fincas: [],
  });

  await usuario.save();
  await registrarAuditoria(req, {
    usuarioId: usuario._id,
    email: usuario.email,
    accion: "REGISTRO_USUARIO",
    recurso: req.originalUrl,
    detalles: { rol: usuario.rol },
  });

  const credenciales = generarCredenciales(usuario);
  return res.status(201).json({
    msg: "Usuario registrado correctamente",
    usuario: usuarioPublico(usuario),
    ...credenciales,
  });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const emailNorm = String(email).toLowerCase().trim();
  const usuario = await Usuario.findOne({ email: emailNorm }).select("+password");

  if (!usuario || !usuario.estado) {
    registrarIntentoFallido(req);
    await registrarAuditoria(req, { email: emailNorm, accion: "LOGIN_FALLIDO", recurso: req.originalUrl, detalles: { motivo: "credenciales_invalidas" } });
    return res.status(401).json({ msg: MENSAJE_CREDENCIALES });
  }

  const now = new Date();
  if (usuario.bloqueadoHasta && usuario.bloqueadoHasta > now) {
    await registrarAuditoria(req, { usuarioId: usuario._id, email: usuario.email, accion: "LOGIN_FALLIDO", recurso: req.originalUrl, detalles: { motivo: "bloqueado" } });
    return res.status(429).json({ msg: "Cuenta temporalmente bloqueada por intentos fallidos. Intente más tarde." });
  }

  const passwordValida = await usuario.validarPassword(String(password));
  if (!passwordValida) {
    usuario.intentosFallidos = (usuario.intentosFallidos || 0) + 1;
    const max = config.auth.maxLoginAttempts;
    if (usuario.intentosFallidos >= max) {
      usuario.bloqueadoHasta = new Date(Date.now() + config.auth.lockMinutes * 60 * 1000);
      usuario.intentosFallidos = 0;
    }
    await usuario.save();
    registrarIntentoFallido(req);
    await registrarAuditoria(req, { usuarioId: usuario._id, email: usuario.email, accion: "LOGIN_FALLIDO", recurso: req.originalUrl, detalles: { motivo: "credenciales_invalidas" } });
    return res.status(401).json({ msg: MENSAJE_CREDENCIALES });
  }

  usuario.intentosFallidos = 0;
  usuario.bloqueadoHasta = null;
  await usuario.save();
  limpiarIntentos(req);

  const credenciales = generarCredenciales(usuario);
  await registrarAuditoria(req, { usuarioId: usuario._id, email: usuario.email, accion: "LOGIN_EXITOSO", recurso: req.originalUrl });
  return res.json({
    msg: "Inicio de sesión exitoso",
    usuario: usuarioPublico(usuario),
    ...credenciales,
  });
}

export async function logout(req, res) {
  const usuario = await Usuario.findById(req.usuario._id);
  if (!usuario) return res.status(401).json({ msg: "Autenticación inválida" });

  await usuario.revocarToken(req.token, "access");
  const { refreshToken } = req.body || {};
  if (refreshToken && typeof refreshToken === "string") {
    try {
      const payload = verificarToken(refreshToken);
      if (payload.type === "refresh" && String(payload.uid) === String(usuario._id)) {
        await usuario.revocarToken(refreshToken, "refresh");
      }
    } catch (_) { /* ignorar refresh token inválido en logout */ }
  }

  await registrarAuditoria(req, { accion: "LOGOUT", recurso: req.originalUrl });
  return res.json({ msg: "Sesión cerrada correctamente" });
}

export async function perfil(req, res) {
  return res.json({ usuario: usuarioPublico(req.usuario) });
}

export async function refresh(req, res) {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(400).json({ msg: "refreshToken es obligatorio" });

  let payload;
  try {
    payload = verificarToken(refreshToken);
  } catch (error) {
    const msg = error.name === "TokenExpiredError" ? "Token expirado" : "Token inválido";
    return res.status(401).json({ msg });
  }
  if (payload.type !== "refresh") return res.status(401).json({ msg: "Token inválido" });

  const usuario = await Usuario.findById(payload.uid);
  if (!usuario || !usuario.estado) return res.status(401).json({ msg: "Autenticación inválida" });
  if (usuario.estaTokenRevocado(refreshToken)) return res.status(401).json({ msg: "Token revocado" });

  // Rotación de refresh token
  await usuario.revocarToken(refreshToken, "refresh");
  const credenciales = generarCredenciales(usuario);
  return res.json({ msg: "Token renovado", usuario: usuarioPublico(usuario), ...credenciales });
}
