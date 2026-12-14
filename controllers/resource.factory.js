import mongoose from "mongoose";
import { registrarAuditoria } from "../services/auditoria.service.js";
import { usuarioTieneAccesoFinca } from "../middlewares/validar-finca.js";
import { parseVersion, updateWithOptimisticConcurrency } from "../helpers/concurrencia.js";
import { AppError } from "../helpers/http.js";
import Finca from "../models/fincas.js";

async function fincasAccesibles(usuario) {
  const fincas = await Finca.find({
    $or: [{ _id: { $in: usuario.fincas || [] } }, { productorId: usuario._id }, { "usuariosAsignados.usuarioId": usuario._id }],
    estado: true,
  }).select("_id").lean();
  return fincas.map((f) => String(f._id));
}

export function createResourceController({
  Model,
  resourceName,
  fincaField = "fincaId",
  allowedCreateFields = [],
  allowedUpdateFields = [],
  populate = [],
  softDelete = false,
}) {
  return {
    async create(req, res) {
      const data = {};
      for (const c of allowedCreateFields) if (req.body[c] !== undefined) data[c] = req.body[c];
      if (fincaField) {
        const fincaId = data[fincaField] || req.body[fincaField];
        if (!fincaId) throw new AppError(400, `El campo ${fincaField} es obligatorio`);
        const permitido = await usuarioTieneAccesoFinca(req.usuario, fincaId);
        if (!permitido) {
          await registrarAuditoria(req, { accion: "ACCESO_DENEGADO_FINCA", fincaId, recurso: req.originalUrl, detalles: { tipo: resourceName } });
          return res.status(403).json({ msg: "No tiene acceso a la finca solicitada" });
        }
        data[fincaField] = fincaId;
      }
      // Asignar campos de auditoría de usuario si existen en schema
      if (Model.schema.path("registradoPor") && !data.registradoPor) data.registradoPor = req.usuario._id;
      if (Model.schema.path("generadoPor") && !data.generadoPor) data.generadoPor = req.usuario._id;
      if (Model.schema.path("tecnicoId") && !data.tecnicoId && req.usuario.rol === "Técnico") data.tecnicoId = req.usuario._id;

      const doc = await Model.create(data);
      await registrarAuditoria(req, { accion: "CREACION_RECURSO", fincaId: doc[fincaField], recurso: req.originalUrl, detalles: { tipo: resourceName, id: doc._id } });
      return res.status(201).json({ [resourceName]: doc });
    },

    async list(req, res) {
      const filter = {};
      if (fincaField) {
        const fincaId = req.query.fincaId;
        if (fincaId) {
          const permitido = await usuarioTieneAccesoFinca(req.usuario, fincaId);
          if (!permitido) {
            await registrarAuditoria(req, { accion: "ACCESO_DENEGADO_FINCA", fincaId, recurso: req.originalUrl });
            return res.status(403).json({ msg: "No tiene acceso a la finca solicitada" });
          }
          filter[fincaField] = fincaId;
        } else {
          filter[fincaField] = { $in: await fincasAccesibles(req.usuario) };
        }
      }
      let q = Model.find(filter).sort({ createdAt: -1 });
      for (const p of populate) q = q.populate(p);
      const items = await q;
      await registrarAuditoria(req, { accion: "CONSULTA_RECURSO", recurso: req.originalUrl, detalles: { tipo: resourceName, cantidad: items.length } });
      return res.json({ items });
    },

    async get(req, res) {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ msg: "Identificador inválido" });
      let q = Model.findById(id);
      for (const p of populate) q = q.populate(p);
      const doc = await q;
      if (!doc) return res.status(404).json({ msg: `${resourceName} no encontrado` });
      if (fincaField) {
        const permitido = await usuarioTieneAccesoFinca(req.usuario, doc[fincaField]);
        if (!permitido) {
          await registrarAuditoria(req, { accion: "ACCESO_DENEGADO_FINCA", fincaId: doc[fincaField], recurso: req.originalUrl });
          return res.status(403).json({ msg: "No tiene acceso a la finca solicitada" });
        }
      }
      return res.json({ [resourceName]: doc });
    },

    async update(req, res) {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ msg: "Identificador inválido" });
      const current = await Model.findById(id);
      if (!current) return res.status(404).json({ msg: `${resourceName} no encontrado` });
      if (fincaField) {
        const permitido = await usuarioTieneAccesoFinca(req.usuario, current[fincaField]);
        if (!permitido) {
          await registrarAuditoria(req, { accion: "ACCESO_DENEGADO_FINCA", fincaId: current[fincaField], recurso: req.originalUrl });
          return res.status(403).json({ msg: "No tiene acceso a la finca solicitada" });
        }
      }
      const { hasV, v } = parseVersion(req.body);
      if (!hasV) throw new AppError(400, "Debe enviar __v para control de concurrencia");
      const data = {};
      for (const c of allowedUpdateFields) if (req.body[c] !== undefined) data[c] = req.body[c];
      if (fincaField) delete data[fincaField]; // no permitir mover recurso entre fincas
      delete data._id; delete data.id; delete data.createdAt; delete data.updatedAt;
      const doc = await updateWithOptimisticConcurrency(Model, id, data, v);
      await registrarAuditoria(req, { accion: "MODIFICACION_RECURSO", fincaId: fincaField ? doc[fincaField] : null, recurso: req.originalUrl, detalles: { tipo: resourceName, id } });
      return res.json({ [resourceName]: doc });
    },

    async remove(req, res) {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ msg: "Identificador inválido" });
      const current = await Model.findById(id);
      if (!current) return res.status(404).json({ msg: `${resourceName} no encontrado` });
      if (fincaField) {
        const permitido = await usuarioTieneAccesoFinca(req.usuario, current[fincaField]);
        if (!permitido) {
          await registrarAuditoria(req, { accion: "ACCESO_DENEGADO_FINCA", fincaId: current[fincaField], recurso: req.originalUrl });
          return res.status(403).json({ msg: "No tiene acceso a la finca solicitada" });
        }
      }
      if (softDelete && Model.schema.path("estado")) {
        current.estado = false;
        await current.save();
      } else {
        await Model.findByIdAndDelete(id);
      }
      await registrarAuditoria(req, { accion: "ELIMINACION_RECURSO", fincaId: fincaField ? current[fincaField] : null, recurso: req.originalUrl, detalles: { tipo: resourceName, id } });
      return res.json({ msg: `${resourceName} eliminado` });
    },
  };
}
