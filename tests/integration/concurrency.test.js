import request from "supertest";
import { describe, it, expect, beforeEach } from "vitest";
import { app } from "../../app.js";
import { resetRateLimitLogin } from "../../middlewares/rate-limit-login.js";

async function registrarYLogin(payload) {
  const reg = await request(app).post("/api/auth/register").send(payload);
  return { token: reg.body.accessToken, usuario: reg.body.usuario };
}

describe("Concurrencia optimista", () => {
  beforeEach(() => resetRateLimitLogin());

  it("detecta conflicto en actualizaciones concurrentes del mismo documento", async () => {
    const p1 = await registrarYLogin({ nombre: "Prod", email: "p1@example.com", password: "Password123", rol: "Productor" });

    const fincaRes = await request(app).post("/api/fincas").set("Authorization", `Bearer ${p1.token}`).send({
      nombre: "Finca C", ubicacion: { departamento: "Caldas", municipio: "Manizales" }, areaTotalM2: 10000,
    });
    const fincaId = fincaRes.body.finca.id || fincaRes.body.finca._id;

    const loteRes = await request(app).post("/api/lotes").set("Authorization", `Bearer ${p1.token}`).send({
      fincaId, codigo: "L-01", nombre: "Lote 1", areaM2: 1000,
    });
    expect(loteRes.status).toBe(201);
    const lote = loteRes.body.lote;
    const loteId = lote.id || lote._id;
    const v = lote.__v;

    const [r1, r2] = await Promise.all([
      request(app).put(`/api/lotes/${loteId}`).set("Authorization", `Bearer ${p1.token}`).send({ __v: v, nombre: "Lote A" }),
      request(app).put(`/api/lotes/${loteId}`).set("Authorization", `Bearer ${p1.token}`).send({ __v: v, nombre: "Lote B" }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([200, 409]);

    const conflicto = [r1, r2].find((r) => r.status === 409);
    expect(conflicto.body.msg).toMatch(/Conflicto de concurrencia/i);

    const latest = await request(app).get(`/api/lotes/${loteId}`).set("Authorization", `Bearer ${p1.token}`);
    expect(latest.status).toBe(200);
    expect(["Lote A", "Lote B"]).toContain(latest.body.lote.nombre);
    expect(latest.body.lote.__v).toBe(v + 1);
  });
});
