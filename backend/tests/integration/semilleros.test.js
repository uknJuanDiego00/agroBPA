import { describe, it, expect } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import app from "../../server.js";
import Usuario from "../../models/usuarios.js";
import Finca from "../../models/fincas.js";
import Lote from "../../models/lotes.js";
import Cultivo from "../../models/cultivos.js";
import Semillero from "../../models/semilleros.js";
import CicloCultivo from "../../models/ciclos_cultivo.js";
import Alerta from "../../models/alertas.js";
import { trasladarALote } from "../../services/semilleroService.js";
import { generarAccessToken } from "../../helpers/generar-jwt.js";

async function crearEscenarioBase() {
  const productorA = await Usuario.create({
    nombre: "Camilo Productor",
    email: "camilo.productor@agrobpa.test",
    password: "Password123",
    rol: "Productor",
  });

  const operarioA = await Usuario.create({
    nombre: "Luis Operario",
    email: "luis.operario@agrobpa.test",
    password: "Password123",
    rol: "Operario",
  });

  const tecnicoA = await Usuario.create({
    nombre: "Ana Tecnica",
    email: "ana.tecnica@agrobpa.test",
    password: "Password123",
    rol: "Técnico",
  });

  const productorB = await Usuario.create({
    nombre: "Otro Productor",
    email: "otro.productor@agrobpa.test",
    password: "Password123",
    rol: "Productor",
  });

  const fincaA = await Finca.create({
    nombre: "Finca La Esperanza",
    ubicacion: { departamento: "Santander", municipio: "San Gil" },
    areaTotalM2: 20000,
    productorId: productorA._id,
    usuariosAsignados: [
      { usuarioId: productorA._id, rolEnFinca: "Productor" },
      { usuarioId: operarioA._id, rolEnFinca: "Operario" },
      { usuarioId: tecnicoA._id, rolEnFinca: "Técnico" },
    ],
  });

  const fincaB = await Finca.create({
    nombre: "Finca Externa",
    ubicacion: { departamento: "Boyacá", municipio: "Tunja" },
    areaTotalM2: 15000,
    productorId: productorB._id,
    usuariosAsignados: [{ usuarioId: productorB._id, rolEnFinca: "Productor" }],
  });

  await Usuario.findByIdAndUpdate(productorA._id, { $addToSet: { fincas: fincaA._id } });
  await Usuario.findByIdAndUpdate(operarioA._id, { $addToSet: { fincas: fincaA._id } });
  await Usuario.findByIdAndUpdate(tecnicoA._id, { $addToSet: { fincas: fincaA._id } });
  await Usuario.findByIdAndUpdate(productorB._id, { $addToSet: { fincas: fincaB._id } });

  const loteA1 = await Lote.create({
    fincaId: fincaA._id,
    codigo: "L-01",
    nombre: "Lote Norte",
    areaM2: 1000,
    estado: "Disponible",
  });

  const loteA2 = await Lote.create({
    fincaId: fincaA._id,
    codigo: "L-02",
    nombre: "Lote Sur",
    areaM2: 500,
    estado: "En Preparación",
  });

  const loteDescanso = await Lote.create({
    fincaId: fincaA._id,
    codigo: "L-03",
    nombre: "Lote Descanso",
    areaM2: 500,
    estado: "En Descanso",
  });

  const loteB = await Lote.create({
    fincaId: fincaB._id,
    codigo: "LB-01",
    nombre: "Lote Ajeno",
    areaM2: 1000,
    estado: "Disponible",
  });

  const cultivoCompleto = await Cultivo.create({
    nombreComun: "Tomate",
    variedad: "Chonto",
    distanciaEntrePlantasM: 0.5,
    distanciaEntreSurcosM: 1.0,
    porcentajeGerminacion: 80,
    porcentajePerdidaSemillero: 10,
    semillasPorGramo: 300,
    diasSemilleroMin: 25,
    diasSemilleroMax: 35,
    diasSemilleroPromedio: 30,
    cicloDiasPromedio: 110,
  });

  const cultivoIncompleto = await Cultivo.create({
    nombreComun: "Cultivo Sin Parametros",
    variedad: "Base",
  });

  return {
    productorA,
    operarioA,
    tecnicoA,
    productorB,
    tokenProductorA: generarAccessToken(productorA),
    tokenOperarioA: generarAccessToken(operarioA),
    tokenTecnicoA: generarAccessToken(tecnicoA),
    tokenProductorB: generarAccessToken(productorB),
    fincaA,
    fincaB,
    loteA1,
    loteA2,
    loteDescanso,
    loteB,
    cultivoCompleto,
    cultivoIncompleto,
  };
}

describe("BE-HUS-05: Módulo de Semilleros, Germinación y Proyección de Trasplante", () => {
  it("verifica validación nativa de esquema en MongoDB ($jsonSchema) e índices creados", async () => {
    const { fincaA, cultivoCompleto, productorA } = await crearEscenarioBase();

    const indicesSemillero = await Semillero.collection.indexes();
    const nombresIndices = indicesSemillero.map((i) => i.name);
    expect(nombresIndices).toContain("fincaId_1_codigo_1");
    expect(nombresIndices).toContain("fincaId_1_estado_1_fechaEstimadaTrasplante_1");

    const indicesAlerta = await Alerta.collection.indexes();
    expect(indicesAlerta.map((i) => i.name)).toContain("idx_alerta_semillero_dedup");

    // Inserción directa saltando Mongoose para comprobar el validador estricto de MongoDB
    await expect(
      Semillero.collection.insertOne({
        fincaId: fincaA._id,
        cultivoId: cultivoCompleto._id,
        codigo: "RAW-BAD",
        tipoPropagacion: "directa",
        tipoMaterial: "semilla",
        cantidadSembrada: 100,
        cantidadGerminadaAcumulada: 0,
        cantidadTrasladadaAcumulada: 0,
        fechaSiembra: new Date(),
        duracionEstimadaDias: 30,
        fechaEstimadaTrasplante: new Date(),
        estado: "Activo",
        registradoPor: productorA._id,
      })
    ).rejects.toThrow();
  });

  it("rechaza peticiones sin autenticación y aplica RBAC + aislamiento entre fincas", async () => {
    const ctx = await crearEscenarioBase();

    // Sin JWT -> 401
    const unauth = await request(app).get("/api/semilleros");
    expect(unauth.status).toBe(401);

    // Operario no puede crear semillero -> 403
    const opCrear = await request(app)
      .post("/api/semilleros")
      .set("Authorization", `Bearer ${ctx.tokenOperarioA}`)
      .send({
        fincaId: String(ctx.fincaA._id),
        cultivoId: String(ctx.cultivoCompleto._id),
        codigo: "SEM-OP",
        tipoPropagacion: "trasplante",
        tipoMaterial: "semilla",
        cantidadSembrada: 100,
        fechaSiembra: "2026-10-01T08:00:00.000Z",
      });
    expect(opCrear.status).toBe(403);

    // Productor A crea semillero correctamente
    const creado = await request(app)
      .post("/api/semilleros")
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({
        fincaId: String(ctx.fincaA._id),
        loteDestinoId: String(ctx.loteA1._id),
        cultivoId: String(ctx.cultivoCompleto._id),
        codigo: "SEM-001",
        tipoPropagacion: "trasplante",
        tipoMaterial: "semilla",
        cantidadSembrada: 100,
        fechaSiembra: "2026-10-01T08:00:00.000Z",
      });
    expect(creado.status).toBe(201);
    const semilleroId = creado.body.semillero.id;

    // Productor B (otra finca) no puede consultar ni germinar ni trasladar -> 403
    const otroGet = await request(app)
      .get(`/api/semilleros/${semilleroId}`)
      .set("Authorization", `Bearer ${ctx.tokenProductorB}`);
    expect(otroGet.status).toBe(403);

    const otroGerm = await request(app)
      .post(`/api/semilleros/${semilleroId}/germinacion`)
      .set("Authorization", `Bearer ${ctx.tokenProductorB}`)
      .send({ cantidadGerminada: 10 });
    expect(otroGerm.status).toBe(403);
  });

  it("estima requerimientos de semilla y plántulas (RQF39, RQF42, RQF43, RQF45) y rechaza si faltan parámetros", async () => {
    const ctx = await crearEscenarioBase();

    // Positiva: semilla para trasplante tomando loteA1 (1000 m²) y catálogo cultivoCompleto
    const resSemilla = await request(app)
      .post("/api/semilleros/estimar")
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({
        loteId: String(ctx.loteA1._id),
        cultivoId: String(ctx.cultivoCompleto._id),
        tipoPropagacion: "trasplante",
        tipoMaterial: "semilla",
      });
    expect(resSemilla.status).toBe(200);
    // 1000 / (0.5 * 1.0) = 2000 plantas; 2000 / (0.8 * 0.9) = 2777.77 -> ceil = 2778
    expect(resSemilla.body.estimacion.plantasRequeridas).toBe(2000);
    expect(resSemilla.body.estimacion.cantidadSugerida).toBe(2778);
    expect(resSemilla.body.estimacion.unidadSugerida).toBe("semillas");
    expect(resSemilla.body.estimacion.conversionPeso.gramosEstimados).toBeCloseTo(9.26, 2);
    expect(resSemilla.body.estimacion.proyeccionSemillero.duracionEstimadaDias).toBe(30);

    // Positiva: plántula para trasplante (solo pérdida en semillero/trasplante 10%)
    const resPlantula = await request(app)
      .post("/api/semilleros/estimar")
      .set("Authorization", `Bearer ${ctx.tokenTecnicoA}`)
      .send({
        fincaId: String(ctx.fincaA._id),
        areaM2: 1000,
        cultivoId: String(ctx.cultivoCompleto._id),
        tipoPropagacion: "trasplante",
        tipoMaterial: "plantula",
      });
    expect(resPlantula.status).toBe(200);
    // ceil(2000 / 0.9) = 2223
    expect(resPlantula.body.estimacion.cantidadSugerida).toBe(2223);
    expect(resPlantula.body.estimacion.unidadSugerida).toBe("plantulas");

    // Negativa: siembra directa con material 'plantula' -> 400
    const resIncoh = await request(app)
      .post("/api/semilleros/estimar")
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({
        areaM2: 1000,
        cultivoId: String(ctx.cultivoCompleto._id),
        tipoPropagacion: "directa",
        tipoMaterial: "plantula",
      });
    expect(resIncoh.status).toBe(400);

    // Negativa: cultivo sin parámetros agronómicos -> 422 (no inventa valores)
    const resFalta = await request(app)
      .post("/api/semilleros/estimar")
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({
        areaM2: 1000,
        cultivoId: String(ctx.cultivoIncompleto._id),
        tipoPropagacion: "trasplante",
        tipoMaterial: "semilla",
      });
    expect(resFalta.status).toBe(422);
  });

  it("solo el trasplante crea semillero; la siembra directa crea ciclo sin semillero (RQF43, RQF44-a, RQF45)", async () => {
    const ctx = await crearEscenarioBase();

    // Negativa: intentar crear semillero con tipoPropagacion = 'directa' -> 400
    const badDirect = await request(app)
      .post("/api/semilleros")
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({
        fincaId: String(ctx.fincaA._id),
        cultivoId: String(ctx.cultivoCompleto._id),
        codigo: "SEM-DIR",
        tipoPropagacion: "directa",
        tipoMaterial: "semilla",
        cantidadSembrada: 500,
        fechaSiembra: "2026-10-01T08:00:00.000Z",
      });
    expect(badDirect.status).toBe(400);
    expect(await Semillero.countDocuments()).toBe(0);

    // Positiva: siembra directa crea CicloCultivo y actualiza Lote sin crear Semillero
    const okDirecta = await request(app)
      .post("/api/semilleros/siembra-directa")
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({
        fincaId: String(ctx.fincaA._id),
        loteId: String(ctx.loteA1._id),
        cultivoId: String(ctx.cultivoCompleto._id),
        tipoPropagacion: "directa",
        fechaSiembra: "2026-10-01T08:00:00.000Z",
        cantidadPlantas: 2000,
      });
    expect(okDirecta.status).toBe(201);
    expect(okDirecta.body.cicloCultivo.tipoPropagacion).toBe("directa");
    expect(await Semillero.countDocuments()).toBe(0);
    const loteActualizado = await Lote.findById(ctx.loteA1._id);
    expect(loteActualizado.estado).toBe("Sembrado");

    // Negativa: crear semillero con cultivo sin diasSemilleroPromedio sin duración manual -> 422
    const sinDuracion = await request(app)
      .post("/api/semilleros")
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({
        fincaId: String(ctx.fincaA._id),
        cultivoId: String(ctx.cultivoIncompleto._id),
        codigo: "SEM-NO-DUR",
        tipoPropagacion: "trasplante",
        tipoMaterial: "semilla",
        cantidadSembrada: 100,
        fechaSiembra: "2026-10-01T08:00:00.000Z",
      });
    expect(sinDuracion.status).toBe(422);

    // Negativa: duración manual fuera de rango del catálogo (25..35) -> 422
    const fueraRango = await request(app)
      .post("/api/semilleros")
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({
        fincaId: String(ctx.fincaA._id),
        cultivoId: String(ctx.cultivoCompleto._id),
        codigo: "SEM-RANGO",
        tipoPropagacion: "trasplante",
        tipoMaterial: "semilla",
        cantidadSembrada: 100,
        fechaSiembra: "2026-10-01T08:00:00.000Z",
        duracionEstimadaDias: 10,
      });
    expect(fueraRango.status).toBe(422);

    // Negativa: lote destino de otra finca -> 400
    const loteAjeno = await request(app)
      .post("/api/semilleros")
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({
        fincaId: String(ctx.fincaA._id),
        loteDestinoId: String(ctx.loteB._id),
        cultivoId: String(ctx.cultivoCompleto._id),
        codigo: "SEM-AJENO",
        tipoPropagacion: "trasplante",
        tipoMaterial: "semilla",
        cantidadSembrada: 100,
        fechaSiembra: "2026-10-01T08:00:00.000Z",
      });
    expect(loteAjeno.status).toBe(400);
  });

  it("controla germinación acumulada sin superar lo sembrado y conserva historial inmutable (RQF44-b)", async () => {
    const ctx = await crearEscenarioBase();

    const creado = await request(app)
      .post("/api/semilleros")
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({
        fincaId: String(ctx.fincaA._id),
        cultivoId: String(ctx.cultivoCompleto._id),
        codigo: "SEM-GERM",
        tipoPropagacion: "trasplante",
        tipoMaterial: "semilla",
        cantidadSembrada: 100,
        fechaSiembra: "2026-10-01T08:00:00.000Z",
      });
    expect(creado.status).toBe(201);
    const id = creado.body.semillero.id;

    // Registro 1 por Operario (40)
    const g1 = await request(app)
      .post(`/api/semilleros/${id}/germinacion`)
      .set("Authorization", `Bearer ${ctx.tokenOperarioA}`)
      .send({
        cantidadGerminada: 40,
        fecha: "2026-10-08T10:00:00.000Z",
        observaciones: "Primer conteo",
      });
    expect(g1.status).toBe(201);
    expect(g1.body.semillero.cantidadGerminadaAcumulada).toBe(40);
    expect(g1.body.semillero.historialGerminacion).toHaveLength(1);
    expect(String(g1.body.semillero.historialGerminacion[0].usuarioId)).toBe(String(ctx.operarioA._id));

    // Registro 2 por Técnico (50) -> acumulado 90
    const g2 = await request(app)
      .post(`/api/semilleros/${id}/germinacion`)
      .set("Authorization", `Bearer ${ctx.tokenTecnicoA}`)
      .send({
        cantidadGerminada: 50,
        fecha: "2026-10-12T10:00:00.000Z",
        observaciones: "Segundo conteo",
      });
    expect(g2.status).toBe(201);
    expect(g2.body.semillero.cantidadGerminadaAcumulada).toBe(90);
    expect(g2.body.semillero.historialGerminacion).toHaveLength(2);
    expect(g2.body.semillero.historialGerminacion[0].cantidadGerminada).toBe(40);
    expect(g2.body.semillero.historialGerminacion[1].cantidadGerminada).toBe(50);

    // Negativa: intentar germinar 15 más (90 + 15 = 105 > 100) -> 409
    const gExceso = await request(app)
      .post(`/api/semilleros/${id}/germinacion`)
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({
        cantidadGerminada: 15,
        fecha: "2026-10-14T10:00:00.000Z",
      });
    expect(gExceso.status).toBe(409);

    // Negativa: fecha anterior a siembra -> 400
    const gFechaMala = await request(app)
      .post(`/api/semilleros/${id}/germinacion`)
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({
        cantidadGerminada: 5,
        fecha: "2026-09-25T10:00:00.000Z",
      });
    expect(gFechaMala.status).toBe(400);

    const persistido = await Semillero.findById(id);
    expect(persistido.cantidadGerminadaAcumulada).toBe(90);
    expect(persistido.historialGerminacion).toHaveLength(2);
  });

  it("ejecuta motor de reglas de alertas de trasplante sin duplicar alertas abiertas (RQF46)", async () => {
    const ctx = await crearEscenarioBase();

    const creado = await request(app)
      .post("/api/semilleros")
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({
        fincaId: String(ctx.fincaA._id),
        loteDestinoId: String(ctx.loteA1._id),
        cultivoId: String(ctx.cultivoCompleto._id),
        codigo: "SEM-ALR",
        tipoPropagacion: "trasplante",
        tipoMaterial: "plantula",
        cantidadSembrada: 200,
        fechaSiembra: "2026-10-01T00:00:00.000Z",
      });
    // fechaEstimadaTrasplante = 2026-10-31, fechaLimiteTrasplante = 2026-11-05
    const id = creado.body.semillero.id;

    // Sin germinadas -> no genera alertas
    const evalSinGerm = await request(app)
      .post("/api/semilleros/alertas/evaluar")
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({
        fincaId: String(ctx.fincaA._id),
        fechaReferencia: "2026-10-31T00:00:00.000Z",
      });
    expect(evalSinGerm.status).toBe(200);
    expect(evalSinGerm.body.alertasActivas).toBe(0);

    // Germinar 180
    await request(app)
      .post(`/api/semilleros/${id}/germinacion`)
      .set("Authorization", `Bearer ${ctx.tokenOperarioA}`)
      .send({ cantidadGerminada: 180, fecha: "2026-10-10T00:00:00.000Z" });

    // Ventana preventiva (2026-10-29, faltan 2 días <= 3)
    const evalProx = await request(app)
      .post("/api/semilleros/alertas/evaluar")
      .set("Authorization", `Bearer ${ctx.tokenTecnicoA}`)
      .send({
        fincaId: String(ctx.fincaA._id),
        fechaReferencia: "2026-10-29T00:00:00.000Z",
        diasAnticipacionPreventiva: 3,
      });
    expect(evalProx.status).toBe(200);
    expect(evalProx.body.alertasNuevas).toBe(1);
    expect(evalProx.body.resultados[0].claveRegla).toBe("TRASPLANTE_PROXIMO");

    // Re-evaluación idéntica no duplica alerta abierta
    const evalProxRep = await request(app)
      .post("/api/semilleros/alertas/evaluar")
      .set("Authorization", `Bearer ${ctx.tokenTecnicoA}`)
      .send({
        fincaId: String(ctx.fincaA._id),
        fechaReferencia: "2026-10-29T00:00:00.000Z",
        diasAnticipacionPreventiva: 3,
      });
    expect(evalProxRep.status).toBe(200);
    expect(evalProxRep.body.alertasNuevas).toBe(0);

    // Día exacto (2026-10-31) -> escala a TRASPLANTE_INMEDIATO (Crítica) y cierra preventiva
    const evalInm = await request(app)
      .post("/api/semilleros/alertas/evaluar")
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({
        fincaId: String(ctx.fincaA._id),
        fechaReferencia: "2026-10-31T00:00:00.000Z",
      });
    expect(evalInm.status).toBe(200);
    expect(evalInm.body.alertasNuevas).toBe(1);
    expect(evalInm.body.resultados[0].claveRegla).toBe("TRASPLANTE_INMEDIATO");
    expect(evalInm.body.resultados[0].alerta.severidad).toBe("Crítica");

    const abiertas = await request(app)
      .get(`/api/semilleros/alertas?fincaId=${ctx.fincaA._id}&resuelta=false`)
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`);
    expect(abiertas.status).toBe(200);
    expect(abiertas.body.items).toHaveLength(1);
    expect(abiertas.body.items[0].claveRegla).toBe("TRASPLANTE_INMEDIATO");
  });

  it("traslada a lote de forma atómica sin exceder lo germinado y revierte en caso de fallo (RQF44-c, RNF022)", async () => {
    const ctx = await crearEscenarioBase();

    const creado = await request(app)
      .post("/api/semilleros")
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({
        fincaId: String(ctx.fincaA._id),
        cultivoId: String(ctx.cultivoCompleto._id),
        codigo: "SEM-TRAS",
        tipoPropagacion: "trasplante",
        tipoMaterial: "semilla",
        cantidadSembrada: 100,
        fechaSiembra: "2026-10-01T00:00:00.000Z",
      });
    const id = creado.body.semillero.id;

    // Germinar 80 (quedan 20 sin germinar)
    await request(app)
      .post(`/api/semilleros/${id}/germinacion`)
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({ cantidadGerminada: 80, fecha: "2026-10-31T00:00:00.000Z" });

    // Negativa: intentar trasladar 85 (> 80 germinadas) -> 409
    const exceso = await request(app)
      .post(`/api/semilleros/${id}/traslado`)
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({
        loteDestinoId: String(ctx.loteA1._id),
        cantidadTrasladada: 85,
        fechaTraslado: "2026-10-31T08:00:00.000Z",
      });
    expect(exceso.status).toBe(409);
    expect(await CicloCultivo.countDocuments()).toBe(0);

    // Negativa: trasladar a lote en descanso -> 409
    const descanso = await request(app)
      .post(`/api/semilleros/${id}/traslado`)
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({
        loteDestinoId: String(ctx.loteDescanso._id),
        cantidadTrasladada: 20,
        fechaTraslado: "2026-10-31T08:00:00.000Z",
      });
    expect(descanso.status).toBe(409);

    // Negativa (atomicidad): simular fallo tras actualizar semillero -> rollback completo
    await expect(
      trasladarALote(
        id,
        {
          loteDestinoId: String(ctx.loteA1._id),
          cantidadTrasladada: 30,
          fechaTraslado: "2026-10-31T08:00:00.000Z",
        },
        ctx.productorA,
        null,
        {
          afterSemilleroUpdate: async () => {
            throw new Error("Fallo simulado en actualización de lote");
          },
        }
      )
    ).rejects.toThrow("Fallo simulado en actualización de lote");

    const postRollback = await Semillero.findById(id);
    expect(postRollback.cantidadTrasladadaAcumulada).toBe(0);
    expect(postRollback.historialTraslados).toHaveLength(0);
    expect(await CicloCultivo.countDocuments()).toBe(0);

    // Positiva: traslado parcial 50 al Lote A1
    const t1 = await request(app)
      .post(`/api/semilleros/${id}/traslado`)
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({
        loteDestinoId: String(ctx.loteA1._id),
        cantidadTrasladada: 50,
        fechaTraslado: "2026-10-31T08:00:00.000Z",
        observaciones: "Primer traslado al norte",
      });
    expect(t1.status).toBe(201);
    expect(t1.body.semillero.cantidadTrasladadaAcumulada).toBe(50);
    expect(t1.body.semillero.cantidadDisponibleTraslado).toBe(30);
    expect(t1.body.semillero.estado).toBe("TrasplantadoParcial");
    expect(t1.body.cicloCultivo.tipoPropagacion).toBe("trasplante");
    expect(t1.body.lote.estado).toBe("Sembrado");

    // Positiva: segundo traslado de los 30 restantes al Lote A2 -> cierra alerta abierta y conserva historial
    const t2 = await request(app)
      .post(`/api/semilleros/${id}/traslado`)
      .set("Authorization", `Bearer ${ctx.tokenTecnicoA}`)
      .send({
        loteDestinoId: String(ctx.loteA2._id),
        cantidadTrasladada: 30,
        fechaTraslado: "2026-11-01T08:00:00.000Z",
        observaciones: "Segundo traslado al sur",
      });
    expect(t2.status).toBe(201);
    expect(t2.body.semillero.cantidadTrasladadaAcumulada).toBe(80);
    expect(t2.body.semillero.cantidadDisponibleTraslado).toBe(0);
    expect(t2.body.semillero.historialTraslados).toHaveLength(2);

    const alertasAbiertas = await Alerta.countDocuments({
      semilleroId: id,
      tipoAlerta: "Trasplante_Semillero",
      resuelta: false,
    });
    expect(alertasAbiertas).toBe(0);
  });

  it("aplica concurrencia optimista (__v) al cancelar semillero y bloquea operaciones posteriores", async () => {
    const ctx = await crearEscenarioBase();

    const creado = await request(app)
      .post("/api/semilleros")
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({
        fincaId: String(ctx.fincaA._id),
        cultivoId: String(ctx.cultivoCompleto._id),
        codigo: "SEM-CANC",
        tipoPropagacion: "trasplante",
        tipoMaterial: "semilla",
        cantidadSembrada: 50,
        fechaSiembra: "2026-10-01T00:00:00.000Z",
      });
    const id = creado.body.semillero.id;

    // Versión __v incorrecta -> 409
    const badVer = await request(app)
      .patch(`/api/semilleros/${id}/cancelar`)
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({ __v: 99, motivo: "Prueba" });
    expect(badVer.status).toBe(409);

    // Versión __v correcta -> 200
    const okCancel = await request(app)
      .patch(`/api/semilleros/${id}/cancelar`)
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({ __v: creado.body.semillero.__v, motivo: "Daño por helada" });
    expect(okCancel.status).toBe(200);
    expect(okCancel.body.semillero.estado).toBe("Cancelado");

    // No permite germinar sobre semillero cancelado -> 409
    const germCancel = await request(app)
      .post(`/api/semilleros/${id}/germinacion`)
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({ cantidadGerminada: 10 });
    expect(germCancel.status).toBe(409);
  });

  it("usa índices en consultas críticas (explain IXSCAN), filtra listados y resiste concurrencia simultánea sin exceder topes", async () => {
    const ctx = await crearEscenarioBase();

    const creado = await request(app)
      .post("/api/semilleros")
      .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
      .send({
        fincaId: String(ctx.fincaA._id),
        cultivoId: String(ctx.cultivoCompleto._id),
        codigo: "SEM-CONC",
        tipoPropagacion: "trasplante",
        tipoMaterial: "semilla",
        cantidadSembrada: 100,
        fechaSiembra: "2026-10-01T00:00:00.000Z",
      });
    const id = creado.body.semillero.id;

    // Verificar plan de ejecución con IXSCAN para consulta crítica por finca, estado y fechaEstimadaTrasplante
    const explain = await Semillero.find({
      fincaId: ctx.fincaA._id,
      estado: "Activo",
      fechaEstimadaTrasplante: { $lte: new Date("2026-12-31T00:00:00.000Z") },
    }).explain("executionStats");

    const planStr = JSON.stringify(explain.queryPlanner?.winningPlan || {});
    expect(planStr).toContain("IXSCAN");

    // Dos germinaciones paralelas de 60 cada una sobre 100 sembradas: como máximo una puede pasar
    const [p1, p2] = await Promise.all([
      request(app)
        .post(`/api/semilleros/${id}/germinacion`)
        .set("Authorization", `Bearer ${ctx.tokenProductorA}`)
        .send({ cantidadGerminada: 60, fecha: "2026-10-10T00:00:00.000Z" }),
      request(app)
        .post(`/api/semilleros/${id}/germinacion`)
        .set("Authorization", `Bearer ${ctx.tokenOperarioA}`)
        .send({ cantidadGerminada: 60, fecha: "2026-10-10T00:00:00.000Z" }),
    ]);

    const statuses = [p1.status, p2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]); // WriteConflict o validación atómica rechaza el segundo con 409

    const postConc = await Semillero.findById(id);
    expect(postConc.cantidadGerminadaAcumulada).toBeLessThanOrEqual(100);
    expect(postConc.cantidadGerminadaAcumulada).toBe(60);

    // Listado filtrado por finca y estado
    const listado = await request(app)
      .get(`/api/semilleros?fincaId=${ctx.fincaA._id}&estado=Germinando`)
      .set("Authorization", `Bearer ${ctx.tokenOperarioA}`);
    expect(listado.status).toBe(200);
    expect(listado.body.items).toHaveLength(1);
    expect(listado.body.items[0].codigo).toBe("SEM-CONC");
  });
});
