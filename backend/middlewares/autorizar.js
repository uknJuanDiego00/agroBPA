import { registrarAuditoria } from "../services/auditoria.service.js";

export const permisosPorRol = {
  Productor: [
    "usuarios:read:self", "usuarios:update:self",
    "fincas:create", "fincas:read", "fincas:update", "fincas:delete",
    "lotes:create", "lotes:read", "lotes:update", "lotes:delete",
    "cultivos:create", "cultivos:read", "cultivos:update", "cultivos:delete",
    "ciclos:create", "ciclos:read", "ciclos:update", "ciclos:delete",
    "alertas:create", "alertas:read", "alertas:update", "alertas:delete",
    "semilleros:create", "semilleros:read", "semilleros:update",
    "semilleros:germinacion", "semilleros:traslado", "semilleros:estimar", "semilleros:alertas",
    "auditoria:read",
  ],
  Operario: [
    "usuarios:read:self", "usuarios:update:self",
    "fincas:read",
    "lotes:read",
    "cultivos:read",
    "ciclos:read",
    "alertas:read", "alertas:update",
    "semilleros:read", "semilleros:germinacion",
  ],
  "Técnico": [
    "usuarios:read:self", "usuarios:update:self",
    "fincas:read",
    "lotes:read",
    "cultivos:create", "cultivos:read", "cultivos:update",
    "ciclos:create", "ciclos:read", "ciclos:update",
    "alertas:create", "alertas:read", "alertas:update",
    "semilleros:create", "semilleros:read", "semilleros:update",
    "semilleros:germinacion", "semilleros:traslado", "semilleros:estimar", "semilleros:alertas",
  ],
};

export function autorizarRoles(...rolesPermitidos) {
  return async (req, res, next) => {
    const usuario = req.usuario;
    if (!usuario) return res.status(401).json({ msg: "Autenticación requerida" });
    if (!rolesPermitidos.includes(usuario.rol)) {
      await registrarAuditoria(req, {
        accion: "ACCESO_DENEGADO_ROL",
        recurso: req.originalUrl,
        detalles: { rol: usuario.rol, rolesPermitidos },
      });
      return res.status(403).json({ msg: "No tiene permisos para realizar esta acción" });
    }
    return next();
  };
}

export function autorizarPermiso(permiso) {
  return async (req, res, next) => {
    const usuario = req.usuario;
    if (!usuario) return res.status(401).json({ msg: "Autenticación requerida" });
    const permisos = permisosPorRol[usuario.rol] || [];
    if (!permisos.includes(permiso)) {
      await registrarAuditoria(req, {
        accion: "ACCESO_DENEGADO_ROL",
        recurso: req.originalUrl,
        detalles: { rol: usuario.rol, permiso },
      });
      return res.status(403).json({ msg: "No tiene permisos para realizar esta acción" });
    }
    return next();
  };
}
