import { AppError } from "../helpers/http.js";

const MS_POR_DIA = 24 * 60 * 60 * 1000;

export function sumarDiasUTC(fecha, dias) {
  const base = new Date(fecha);
  return new Date(base.getTime() + dias * MS_POR_DIA);
}

/**
 * RQF45: Calcula la duración del semillero y las fechas proyectadas de trasplante
 * únicamente a partir de los parámetros aprobados en el catálogo Cultivo
 * (o una duración explícita validada contra los límites del catálogo).
 */
export function calcularDuracionSemillero({ cultivo, fechaSiembra, duracionDiasManual }) {
  if (!cultivo) {
    throw new AppError(404, "El cultivo especificado no existe en el catálogo");
  }
  if (cultivo.estado === false) {
    throw new AppError(400, "El cultivo seleccionado está inactivo en el catálogo");
  }

  const minCatalogo = cultivo.diasSemilleroMin ?? null;
  const maxCatalogo = cultivo.diasSemilleroMax ?? null;
  let promedioCatalogo = cultivo.diasSemilleroPromedio ?? null;

  if (promedioCatalogo == null && minCatalogo != null && maxCatalogo != null) {
    promedioCatalogo = Math.round((minCatalogo + maxCatalogo) / 2);
  }

  let duracionEstimadaDias;
  let fuenteDuracion;

  if (duracionDiasManual !== undefined && duracionDiasManual !== null) {
    const manual = Number(duracionDiasManual);
    if (!Number.isInteger(manual) || manual < 1) {
      throw new AppError(400, "duracionEstimadaDias debe ser un número entero mayor o igual a 1");
    }
    if (minCatalogo != null && manual < minCatalogo) {
      throw new AppError(
        422,
        `La duración (${manual} días) es inferior al mínimo del catálogo (${minCatalogo} días)`
      );
    }
    if (maxCatalogo != null && manual > maxCatalogo) {
      throw new AppError(
        422,
        `La duración (${manual} días) supera el máximo del catálogo (${maxCatalogo} días)`
      );
    }
    duracionEstimadaDias = manual;
    fuenteDuracion = "parametro_validado_con_catalogo";
  } else if (promedioCatalogo != null) {
    duracionEstimadaDias = Math.round(promedioCatalogo);
    fuenteDuracion = "catalogo_cultivo";
  } else {
    throw new AppError(
      422,
      `Falta el parámetro agronómico 'diasSemilleroPromedio' en el catálogo para el cultivo '${cultivo.nombreComun}'. No se puede proyectar la duración sin inventar parámetros.`
    );
  }

  const fechaBase = new Date(fechaSiembra);
  if (Number.isNaN(fechaBase.getTime())) {
    throw new AppError(400, "La fecha de siembra no es válida");
  }

  return {
    duracionEstimadaDias,
    fuenteDuracion,
    diasSemilleroMin: minCatalogo,
    diasSemilleroMax: maxCatalogo,
    fechaMinimaTrasplante: minCatalogo != null ? sumarDiasUTC(fechaBase, minCatalogo) : null,
    fechaEstimadaTrasplante: sumarDiasUTC(fechaBase, duracionEstimadaDias),
    fechaLimiteTrasplante: maxCatalogo != null ? sumarDiasUTC(fechaBase, maxCatalogo) : null,
  };
}

/**
 * RQF39 + RQF42 + RQF43 + RQF45:
 * Calcula densidad de siembra, cantidad de plantas requeridas,
 * cantidad sugerida de semilla o plántulas a adquirir y duración proyectada de semillero.
 * Rechaza con 422 si faltan parámetros agronómicos obligatorios en el catálogo.
 */
export function estimarRequerimientoSiembra({
  cultivo,
  lote = null,
  areaM2,
  densidadPlantasM2,
  distanciaEntrePlantasM,
  distanciaEntreSurcosM,
  tipoPropagacion,
  tipoMaterial,
  porcentajeGerminacion,
  porcentajePerdidaSemillero,
}) {
  if (!cultivo) {
    throw new AppError(404, "El cultivo no existe en el catálogo");
  }
  if (cultivo.estado === false) {
    throw new AppError(400, "El cultivo está inactivo en el catálogo");
  }

  if (!["directa", "trasplante"].includes(tipoPropagacion)) {
    throw new AppError(400, "tipoPropagacion debe ser 'directa' o 'trasplante'");
  }
  if (!["semilla", "plantula"].includes(tipoMaterial)) {
    throw new AppError(400, "tipoMaterial debe ser 'semilla' o 'plantula'");
  }
  if (tipoPropagacion === "directa" && tipoMaterial === "plantula") {
    throw new AppError(
      400,
      "La siembra directa en campo se realiza con 'semilla'; el material 'plantula' corresponde a 'trasplante'"
    );
  }

  const areaEfectivaM2 = Number(areaM2 ?? lote?.areaM2);
  if (!Number.isFinite(areaEfectivaM2) || areaEfectivaM2 <= 0) {
    throw new AppError(400, "El área en m² (areaM2 o lote.areaM2) debe ser mayor a 0");
  }

  const dPlanta = distanciaEntrePlantasM ?? cultivo.distanciaEntrePlantasM ?? null;
  const dSurco = distanciaEntreSurcosM ?? cultivo.distanciaEntreSurcosM ?? null;

  let densidadEfectivaM2;
  let plantasRequeridas;
  let metodoDensidad;

  if (dPlanta != null && dSurco != null) {
    const dp = Number(dPlanta);
    const ds = Number(dSurco);
    if (!Number.isFinite(dp) || dp <= 0 || !Number.isFinite(ds) || ds <= 0) {
      throw new AppError(400, "Las distancias entre plantas y surcos deben ser mayores a 0");
    }
    const areaPorPlantaM2 = dp * ds;
    densidadEfectivaM2 = Number((1 / areaPorPlantaM2).toFixed(4));
    plantasRequeridas = Math.floor(areaEfectivaM2 / areaPorPlantaM2);
    metodoDensidad = "distancias_siembra_RQF39";
  } else if (densidadPlantasM2 != null) {
    const dens = Number(densidadPlantasM2);
    if (!Number.isFinite(dens) || dens <= 0) {
      throw new AppError(400, "densidadPlantasM2 debe ser mayor a 0");
    }
    densidadEfectivaM2 = dens;
    plantasRequeridas = Math.floor(areaEfectivaM2 * dens);
    metodoDensidad = "densidad_directa";
  } else {
    throw new AppError(
      422,
      `Faltan parámetros de densidad o distancias (distanciaEntrePlantasM y distanciaEntreSurcosM) en el catálogo para '${cultivo.nombreComun}'.`
    );
  }

  if (plantasRequeridas < 1) {
    throw new AppError(
      422,
      "El área y distancias configuradas producen menos de 1 planta requerida; verifique las unidades en metros y m²."
    );
  }

  let cantidadSugerida;
  let unidadSugerida;
  let germinacionUsada = null;
  let perdidaUsada = 0;
  let formulaAplicada;
  let conversionPeso = null;
  const advertencias = [];

  if (tipoMaterial === "semilla") {
    const germ = porcentajeGerminacion ?? cultivo.porcentajeGerminacion ?? null;
    if (germ == null) {
      throw new AppError(
        422,
        `Falta el parámetro 'porcentajeGerminacion' en el catálogo para '${cultivo.nombreComun}'. No se puede estimar semilla sin este dato.`
      );
    }
    const germNum = Number(germ);
    if (!Number.isFinite(germNum) || germNum <= 0 || germNum > 100) {
      throw new AppError(400, "porcentajeGerminacion debe estar entre 1 y 100");
    }

    const perdida = porcentajePerdidaSemillero ?? cultivo.porcentajePerdidaSemillero ?? 0;
    const perdidaNum = Number(perdida);
    if (!Number.isFinite(perdidaNum) || perdidaNum < 0 || perdidaNum >= 100) {
      throw new AppError(400, "porcentajePerdidaSemillero debe estar entre 0 y 99");
    }

    const factorEfectivo = (germNum / 100) * (1 - perdidaNum / 100);
    cantidadSugerida = Math.ceil(plantasRequeridas / factorEfectivo);
    unidadSugerida = "semillas";
    germinacionUsada = germNum;
    perdidaUsada = perdidaNum;
    formulaAplicada = "ceil(plantasRequeridas / ((porcentajeGerminacion / 100) * (1 - porcentajePerdidaSemillero / 100)))";

    const semillasPorGramo =
      cultivo.semillasPorGramo ??
      (cultivo.pesoMilSemillasG ? 1000 / Number(cultivo.pesoMilSemillasG) : null);

    if (semillasPorGramo && Number(semillasPorGramo) > 0) {
      const gramos = Number((cantidadSugerida / Number(semillasPorGramo)).toFixed(2));
      const kilogramos = Number((gramos / 1000).toFixed(4));
      conversionPeso = {
        gramosEstimados: gramos,
        kilogramosEstimados: kilogramos,
        semillasPorGramo: Number(Number(semillasPorGramo).toFixed(4)),
      };
    } else {
      advertencias.push(
        "El catálogo del cultivo no define semillasPorGramo ni pesoMilSemillasG; la estimación se entrega únicamente en unidades."
      );
    }
  } else {
    // Material vegetal (plántula lista para trasplante)
    const perdida = porcentajePerdidaSemillero ?? cultivo.porcentajePerdidaSemillero ?? 0;
    const perdidaNum = Number(perdida);
    if (!Number.isFinite(perdidaNum) || perdidaNum < 0 || perdidaNum >= 100) {
      throw new AppError(400, "porcentajePerdidaSemillero debe estar entre 0 y 99");
    }
    const factorSupervivencia = 1 - perdidaNum / 100;
    cantidadSugerida = Math.ceil(plantasRequeridas / factorSupervivencia);
    unidadSugerida = "plantulas";
    perdidaUsada = perdidaNum;
    formulaAplicada = "ceil(plantasRequeridas / (1 - porcentajePerdidaSemillero / 100))";
  }

  let proyeccionSemillero = null;
  if (tipoPropagacion === "trasplante") {
    if (cultivo.diasSemilleroPromedio != null || (cultivo.diasSemilleroMin != null && cultivo.diasSemilleroMax != null)) {
      const dur = calcularDuracionSemillero({
        cultivo,
        fechaSiembra: new Date(),
      });
      proyeccionSemillero = {
        requiereSemillero: true,
        duracionEstimadaDias: dur.duracionEstimadaDias,
        diasSemilleroMin: dur.diasSemilleroMin,
        diasSemilleroMax: dur.diasSemilleroMax,
      };
    } else {
      proyeccionSemillero = {
        requiereSemillero: true,
        duracionEstimadaDias: null,
      };
      advertencias.push(
        "El catálogo del cultivo no define diasSemilleroPromedio; deberá configurarse antes de registrar el semillero."
      );
    }
  } else {
    proyeccionSemillero = {
      requiereSemillero: false,
      duracionEstimadaDias: 0,
    };
  }

  return {
    cultivo: {
      id: cultivo._id || cultivo.id,
      nombreComun: cultivo.nombreComun,
      variedad: cultivo.variedad || null,
    },
    tipoPropagacion,
    tipoMaterial,
    areaM2: areaEfectivaM2,
    densidadPlantasM2: densidadEfectivaM2,
    plantasRequeridas,
    cantidadSugerida,
    unidadSugerida,
    conversionPeso,
    proyeccionSemillero,
    parametrosUtilizados: {
      metodoDensidad,
      distanciaEntrePlantasM: dPlanta != null ? Number(dPlanta) : null,
      distanciaEntreSurcosM: dSurco != null ? Number(dSurco) : null,
      porcentajeGerminacion: germinacionUsada,
      porcentajePerdidaSemillero: perdidaUsada,
      formulaAplicada,
      reglaRedondeo: "Math.floor para plantas por área; Math.ceil para material a adquirir",
    },
    advertencias,
  };
}
