import { Router } from "express";
import { param, body } from "express-validator";
import { validarJWT } from "../middlewares/validar-jwt.js";
import { autorizarPermiso } from "../middlewares/autorizar.js";
import { validarCampos } from "../middlewares/validar-campos.js";
import { asyncHandler } from "../helpers/http.js";

export function createResourceRouter({ controller, permisos, createValidations = [], updateValidations = [], methods = ["create", "list", "get", "update", "remove"] }) {
  const router = Router();
  router.use(validarJWT);
  const idParam = [param("id").isMongoId().withMessage("ID inválido")];

  if (methods.includes("create")) router.post("/", autorizarPermiso(permisos.create), createValidations, validarCampos, asyncHandler(controller.create));
  if (methods.includes("list")) router.get("/", autorizarPermiso(permisos.read), asyncHandler(controller.list));
  if (methods.includes("get")) router.get("/:id", autorizarPermiso(permisos.read), idParam, validarCampos, asyncHandler(controller.get));
  if (methods.includes("update")) router.put("/:id", autorizarPermiso(permisos.update), [...idParam, body("__v").exists().isInt({ min: 0 }).withMessage("__v es obligatorio para control de concurrencia"), ...updateValidations], validarCampos, asyncHandler(controller.update));
  if (methods.includes("remove")) router.delete("/:id", autorizarPermiso(permisos.delete), idParam, validarCampos, asyncHandler(controller.remove));
  return router;
}
