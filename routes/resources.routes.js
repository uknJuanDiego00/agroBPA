import { body } from "express-validator";
import Lote from "../models/lotes.js";
import Actividad from "../models/actividades.js";
import LaborAgricola from "../models/labores_agricolas.js";
import MonitoreoFitosanitario from "../models/monitoreos_fitosanitarios.js";
import Finanza from "../models/finanzas.js";
import Reporte from "../models/reportes.js";
import CicloCultivo from "../models/ciclos_cultivo.js";
import EtapaCultivo from "../models/etapas_cultivo.js";
import Alerta from "../models/alertas.js";
import Cultivo from "../models/cultivos.js";
import DispositivoIoT from "../models/dispositivos_iot.js";
import LecturaIoT from "../models/lecturas_iot.js";
import { createResourceController } from "../controllers/resource.factory.js";
import { createResourceRouter } from "./resource.router.js";

export function montarRutasRecursos(app) {
  app.use("/api/lotes", createResourceRouter({
    controller: createResourceController({
      Model: Lote, resourceName: "lote", fincaField: "fincaId",
      allowedCreateFields: ["fincaId", "codigo", "nombre", "areaM2", "tipoSuelo", "cultivoActualId", "estado"],
      allowedUpdateFields: ["codigo", "nombre", "areaM2", "tipoSuelo", "cultivoActualId", "estado"],
    }),
    permisos: { create: "lotes:create", read: "lotes:read", update: "lotes:update", delete: "lotes:delete" },
    createValidations: [body("fincaId").isMongoId(), body("codigo").notEmpty(), body("nombre").notEmpty(), body("areaM2").isFloat({ gt: 0 })],
  }));

  app.use("/api/actividades", createResourceRouter({
    controller: createResourceController({
      Model: Actividad, resourceName: "actividad", fincaField: "fincaId",
      allowedCreateFields: ["fincaId", "loteId", "tipoActividad", "descripcion", "fechaProgramada", "fechaEjecucion", "responsableId", "insumosUtilizados", "estado", "observaciones"],
      allowedUpdateFields: ["loteId", "tipoActividad", "descripcion", "fechaProgramada", "fechaEjecucion", "responsableId", "insumosUtilizados", "estado", "observaciones"],
    }),
    permisos: { create: "actividades:create", read: "actividades:read", update: "actividades:update", delete: "actividades:delete" },
    createValidations: [body("fincaId").isMongoId(), body("loteId").isMongoId(), body("tipoActividad").notEmpty(), body("descripcion").notEmpty(), body("fechaProgramada").isISO8601(), body("responsableId").isMongoId()],
  }));

  app.use("/api/labores", createResourceRouter({
    controller: createResourceController({
      Model: LaborAgricola, resourceName: "labor", fincaField: "fincaId",
      allowedCreateFields: ["fincaId", "loteId", "actividadId", "operarioId", "laborRealizada", "horasTrabajadas", "fechaLabor", "condicionesClimaticas", "estado"],
      allowedUpdateFields: ["loteId", "actividadId", "operarioId", "laborRealizada", "horasTrabajadas", "fechaLabor", "condicionesClimaticas", "estado"],
    }),
    permisos: { create: "labores:create", read: "labores:read", update: "labores:update", delete: "labores:delete" },
    createValidations: [body("fincaId").isMongoId(), body("loteId").isMongoId(), body("operarioId").isMongoId(), body("laborRealizada").notEmpty(), body("horasTrabajadas").isFloat({ gt: 0 })],
  }));

  app.use("/api/monitoreos", createResourceRouter({
    controller: createResourceController({
      Model: MonitoreoFitosanitario, resourceName: "monitoreo", fincaField: "fincaId",
      allowedCreateFields: ["fincaId", "loteId", "tecnicoId", "tipoMonitoreo", "nombreAgente", "incidenciaPorcentaje", "severidad", "umbralEconomicoSuperado", "recomendacionTecnica", "fechaMonitoreo"],
      allowedUpdateFields: ["loteId", "tecnicoId", "tipoMonitoreo", "nombreAgente", "incidenciaPorcentaje", "severidad", "umbralEconomicoSuperado", "recomendacionTecnica", "fechaMonitoreo"],
    }),
    permisos: { create: "monitoreos:create", read: "monitoreos:read", update: "monitoreos:update", delete: "monitoreos:delete" },
    createValidations: [body("fincaId").isMongoId(), body("loteId").isMongoId(), body("tecnicoId").optional().isMongoId(), body("tipoMonitoreo").notEmpty(), body("nombreAgente").notEmpty(), body("incidenciaPorcentaje").isFloat({ min: 0, max: 100 })],
  }));

  app.use("/api/finanzas", createResourceRouter({
    controller: createResourceController({
      Model: Finanza, resourceName: "finanza", fincaField: "fincaId",
      allowedCreateFields: ["fincaId", "tipoMovimiento", "categoria", "monto", "concepto", "fecha", "registradoPor", "soporteFactura"],
      allowedUpdateFields: ["tipoMovimiento", "categoria", "monto", "concepto", "fecha", "soporteFactura"],
    }),
    permisos: { create: "finanzas:create", read: "finanzas:read", update: "finanzas:update", delete: "finanzas:delete" },
    createValidations: [body("fincaId").isMongoId(), body("tipoMovimiento").isIn(["Ingreso", "Egreso"]), body("categoria").notEmpty(), body("monto").isFloat({ min: 0 }), body("concepto").notEmpty()],
  }));

  app.use("/api/reportes", createResourceRouter({
    controller: createResourceController({
      Model: Reporte, resourceName: "reporte", fincaField: "fincaId",
      allowedCreateFields: ["fincaId", "tipoReporte", "titulo", "parametros", "generadoPor", "archivoUrl", "formato"],
      allowedUpdateFields: ["tipoReporte", "titulo", "parametros", "archivoUrl", "formato"],
    }),
    permisos: { create: "reportes:create", read: "reportes:read", update: "reportes:update", delete: "reportes:delete" },
    createValidations: [body("fincaId").isMongoId(), body("tipoReporte").notEmpty(), body("titulo").notEmpty()],
  }));

  app.use("/api/ciclos-cultivo", createResourceRouter({
    controller: createResourceController({
      Model: CicloCultivo, resourceName: "cicloCultivo", fincaField: "fincaId",
      allowedCreateFields: ["fincaId", "loteId", "cultivoId", "fechaSiembra", "fechaEstimadaCosecha", "densidadPlantasM2", "estado"],
      allowedUpdateFields: ["loteId", "cultivoId", "fechaSiembra", "fechaEstimadaCosecha", "densidadPlantasM2", "estado"],
    }),
    permisos: { create: "ciclos:create", read: "ciclos:read", update: "ciclos:update", delete: "ciclos:delete" },
    createValidations: [body("fincaId").isMongoId(), body("loteId").isMongoId(), body("cultivoId").isMongoId(), body("fechaSiembra").isISO8601()],
  }));

  app.use("/api/etapas-cultivo", createResourceRouter({
    controller: createResourceController({
      Model: EtapaCultivo, resourceName: "etapaCultivo", fincaField: "fincaId",
      allowedCreateFields: ["cicloCultivoId", "fincaId", "nombreEtapa", "fechaInicio", "fechaFin", "observaciones", "estado"],
      allowedUpdateFields: ["cicloCultivoId", "nombreEtapa", "fechaInicio", "fechaFin", "observaciones", "estado"],
    }),
    permisos: { create: "etapas:create", read: "etapas:read", update: "etapas:update", delete: "etapas:delete" },
    createValidations: [body("fincaId").isMongoId(), body("cicloCultivoId").isMongoId(), body("nombreEtapa").notEmpty(), body("fechaInicio").isISO8601()],
  }));

  app.use("/api/alertas", createResourceRouter({
    controller: createResourceController({
      Model: Alerta, resourceName: "alerta", fincaField: "fincaId",
      allowedCreateFields: ["fincaId", "loteId", "tipoAlerta", "severidad", "titulo", "mensaje", "resuelta"],
      allowedUpdateFields: ["loteId", "tipoAlerta", "severidad", "titulo", "mensaje", "resuelta", "leidaPor"],
    }),
    permisos: { create: "alertas:create", read: "alertas:read", update: "alertas:update", delete: "alertas:delete" },
    createValidations: [body("fincaId").isMongoId(), body("tipoAlerta").notEmpty(), body("titulo").notEmpty(), body("mensaje").notEmpty()],
  }));

  app.use("/api/cultivos", createResourceRouter({
    controller: createResourceController({
      Model: Cultivo, resourceName: "cultivo", fincaField: null,
      allowedCreateFields: ["nombreComun", "nombreCientifico", "variedad", "densidadSiembraRecomendada", "cicloDiasPromedio", "temperaturaOptima", "humedadOptima", "estado"],
      allowedUpdateFields: ["nombreComun", "nombreCientifico", "variedad", "densidadSiembraRecomendada", "cicloDiasPromedio", "temperaturaOptima", "humedadOptima", "estado"],
    }),
    permisos: { create: "cultivos:create", read: "cultivos:read", update: "cultivos:update", delete: "cultivos:delete" },
    createValidations: [body("nombreComun").notEmpty()],
  }));

  app.use("/api/dispositivos-iot", createResourceRouter({
    controller: createResourceController({
      Model: DispositivoIoT, resourceName: "dispositivoIoT", fincaField: "fincaId",
      allowedCreateFields: ["fincaId", "loteId", "codigoDispositivo", "tipoDispositivo", "modelo", "estado", "claveAccesoHash", "ultimaLectura"],
      allowedUpdateFields: ["loteId", "tipoDispositivo", "modelo", "estado", "ultimaLectura"],
    }),
    permisos: { create: "iot:create", read: "iot:read", update: "iot:update", delete: "iot:delete" },
    createValidations: [body("fincaId").isMongoId(), body("loteId").isMongoId(), body("codigoDispositivo").notEmpty(), body("tipoDispositivo").notEmpty(), body("claveAccesoHash").notEmpty()],
  }));

  app.use("/api/lecturas-iot", createResourceRouter({
    controller: createResourceController({
      Model: LecturaIoT, resourceName: "lecturaIoT", fincaField: "fincaId",
      allowedCreateFields: ["dispositivoId", "fincaId", "variable", "valor", "unidad", "fechaHora"],
      allowedUpdateFields: ["variable", "valor", "unidad", "fechaHora"],
      softDelete: false,
    }),
    permisos: { create: "lecturas:create", read: "lecturas:read" },
    methods: ["create", "list", "get"],
    createValidations: [body("fincaId").isMongoId(), body("dispositivoId").isMongoId(), body("variable").notEmpty(), body("valor").isNumeric(), body("unidad").notEmpty()],
  }));
}
