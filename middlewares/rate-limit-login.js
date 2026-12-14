import { config } from "../config/env.js";

const intentos = new Map(); // key -> { count, firstAt, blockedUntil }

function keyFor(req) {
  const email = String(req.body?.email || "").toLowerCase().trim();
  return `${req.ip}:${email}`;
}

export function rateLimitLogin(req, res, next) {
  const key = keyFor(req);
  const now = Date.now();
  const windowMs = config.auth.loginWindowMinutes * 60 * 1000;
  const lockMs = config.auth.lockMinutes * 60 * 1000;
  const max = config.auth.maxLoginAttempts;
  const entry = intentos.get(key);

  if (entry?.blockedUntil && entry.blockedUntil > now) {
    return res.status(429).json({ msg: "Demasiados intentos de autenticación. Intente más tarde." });
  }
  if (!entry || now - entry.firstAt > windowMs) {
    intentos.set(key, { count: 0, firstAt: now, blockedUntil: null });
    return next();
  }
  if (entry.count >= max) {
    entry.blockedUntil = now + lockMs;
    intentos.set(key, entry);
    return res.status(429).json({ msg: "Demasiados intentos de autenticación. Intente más tarde." });
  }
  return next();
}

export function registrarIntentoFallido(req) {
  const key = keyFor(req);
  const now = Date.now();
  const windowMs = config.auth.loginWindowMinutes * 60 * 1000;
  const lockMs = config.auth.lockMinutes * 60 * 1000;
  const max = config.auth.maxLoginAttempts;
  const entry = intentos.get(key);
  if (!entry || now - entry.firstAt > windowMs) {
    intentos.set(key, { count: 1, firstAt: now, blockedUntil: null });
    return;
  }
  entry.count += 1;
  if (entry.count >= max) entry.blockedUntil = now + lockMs;
  intentos.set(key, entry);
}

export function limpiarIntentos(req) {
  intentos.delete(keyFor(req));
}

export function resetRateLimitLogin() {
  intentos.clear();
}
