import request from "supertest";
import { describe, it, expect, beforeEach } from "vitest";
import { app } from "../../app.js";
import { resetRateLimitLogin } from "../../middlewares/rate-limit-login.js";

async function registrarYLogin(payload) {
  const reg = await request(app).post("/api/auth/register").send(payload);
  return { reg, token: reg.body.accessToken, usuario: reg.body.usuario };
}

describe("RBAC y aislamiento por finca", () => {
  beforeEach(() => resetRateLimitLogin());

  it("impide acceso a recursos de otra finca", async () => {
    const p1 = await registrarYLogin({ nombre: "Prod Uno", email: "p1@example.com", password: "Password123", rol: "Productor" });
    const p2 = await registrarYLogin({ nombre: "Prod Dos", email: "p2@example.com", password: "Password123", rol: "Productor" });

    const fincaRes = await request(app).post("/api/fincas").set("Authorization", `Bearer ${p1.token}`).send({
      nombre: "Finca 1", ubicacion: { departamento: "Caldas", municipio: "Manizales" }, areaTotalM2: 10000,
    });
    expect(fincaRes.status).toBe(201);
    const fincaId = fincaRes.body.finca.id || fincaRes.body.finca._id;

    const loteRes = await request(app).post("/api/lotes").set("Authorization", `Bearer ${p1.token}`).send({
      fincaId, codigo: "L-01", nombre: "Lote 1", areaM2: 1000,
    });
    expect(loteRes.status).toBe(201);
    const loteId = loteRes.body.lote.id || loteRes.body.lote._id;

    const accesoOtro = await request(app).get(`/api/lotes/${loteId}`).set("Authorization", `Bearer ${p2.token}`);
    expect(accesoOtro.status).toBe(403);

    const listarOtro = await request(app).get(`/api/lotes?fincaId=${fincaId}`).set("Authorization", `Bearer ${p2.token}`);
    expect(listarOtro.status).toBe(403);
  });

  it("aplica RBAC por rol y evita escalamiento de privilegios", async () => {
    const productor = await registrarYLogin({ nombre: "Prod", email: "prod@example.com", password: "Password123", rol: "Productor" });
    const operario = await registrarYLogin({ nombre: "Oper", email: "oper@example.com", password: "Password123", rol: "Operario" });

    const fincaRes = await request(app).post("/api/fincas").set("Authorization", `Bearer ${productor.token}`).send({
      nombre: "Finca RBAC", ubicacion: { departamento: "Caldas", municipio: "Manizales" }, areaTotalM2: 5000,
    });
    expect(fincaRes.status).toBe(201);

    const crearFincaOperario = await request(app).post("/api/fincas").set("Authorization", `Bearer ${operario.token}`).send({
      nombre: "No Debe", ubicacion: { departamento: "Caldas", municipio: "Manizales" }, areaTotalM2: 1000,
    });
    expect(crearFincaOperario.status).toBe(403);

    const selfUpdate = await request(app).patch("/api/usuarios/me")
      .set("Authorization", `Bearer ${operario.token}`)
      .send({ __v: operario.usuario.__v ?? 0, nombre: "Operario Editado", rol: "Productor" });
    expect(selfUpdate.status).toBe(400);
  });
});
