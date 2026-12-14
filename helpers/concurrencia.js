import mongoose from "mongoose";
import { AppError } from "./http.js";

export function parseVersion(body) {
  const hasV = Object.prototype.hasOwnProperty.call(body || {}, "__v");
  if (!hasV) return { hasV: false };
  const v = body.__v;
  if (v === null || v === undefined || v === "" || !Number.isInteger(Number(v)) || Number(v) < 0) {
    throw new AppError(400, "La versión __v es inválida");
  }
  return { hasV: true, v: Number(v) };
}

export async function updateWithOptimisticConcurrency(Model, id, data, expectedVersion) {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new AppError(400, "Identificador inválido");
  const current = await Model.findById(id);
  if (!current) return null;

  if (expectedVersion !== undefined) {
    if (Number(current.__v) !== Number(expectedVersion)) {
      const err = new mongoose.Error.VersionError(current, Number(expectedVersion), ["__v"]);
      throw err;
    }
  }

  Object.assign(current, data);
  await current.save(); // Mongoose incrementa __v en documentos versionados
  return current;
}
