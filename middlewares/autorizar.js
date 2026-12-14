import { registrarAuditoria } from "../services/auditoria.service.js";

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

export const permisosPorRol = {
  Productor: [
    "usuarios:read:self", "usuarios:update:self",
    "fincas:create", "fincas:read", "fincas:update", "fincas:delete",
    "lotes:create", "lotes:read", "lotes:update", "lotes:delete",
    "cultivos:create", "cultivos:read", "cultivos:update", "cultivos:delete",
    "ciclos:create", "ciclos:read", "ciclos:update", "ciclos:delete",
    "etapas:create", "etapas:read", "etapas:update", "etapas:delete",
    "actividades:create", "actividades:read", "actividades:update", "actividades:delete",
    "labores:create", "labores:read", "labores:update", "labores:delete",
    "monitoreos:create", "monitoreos:read", "monitoreos:update", "monitoreos:delete",
    "alertas:create", "alertas:read", "alertas:update", "alertas:delete",
    "finanzas:create", "finanzas:read", "finanzas:update", "finanzas:delete",
    "reportes:create", "reportes:read", "reportes:update", "reportes:delete",
    "iot:create", "iot:read", "iot:update", "iot:delete",
    "lecturas:create", "lecturas:read",
    "auditoria:read",
  ],
  Operario: [
    "usuarios:read:self", "usuarios:update:self",
    "fincas:read",
    "lotes:read",
    "cultivos:read",
    "ciclos:read",
    "etapas:read",
    "actividades:read", "actividades:update",
    "labores:create", "labores:read", "labores:update",
    "monitoreos:read",
    "alertas:read", "alertas:update",
    "iot:read",
    "lecturas:read",
  ],
  "Técnico": [
    "usuarios:read:self", "usuarios:update:self",
    "fincas:read",
    "lotes:read",
    "cultivos:read",
    "ciclos:read",
    "etapas:read", "etapas:update",
    "actividades:read",
    "labores:read",
    "monitoreos:create", "monitoreos:read", "monitoreos:update",
    "alertas:read", "alertas:update",
    "reportes:create", "reportes:read",
    "iot:read",
    "lecturas:read",
  ],
};
