import request from "supertest";
import { describe, it, expect, beforeEach } from "vitest";
import { app } from "../../app.js";
import Usuario from "../../models/usuarios.js";
import { resetRateLimitLogin } from "../../middlewares/rate-limit-login.js";

const baseUser = {
  nombre: "Juan Productor",
  email: "juan@example.com",
  password: "Password123",
  rol: "Productor",
};

describe("Auth", () => {
  beforeEach(() => {
    resetRateLimitLogin();
  });

  it("registra usuario válido y no expone password", async () => {
    const res = await request(app).post("/api/auth/register").send(baseUser);
    expect(res.status).toBe(201);
    expect(res.body.usuario.email).toBe(baseUser.email);
    expect(res.body.usuario.password).toBeUndefined();
    expect(res.body.accessToken).toBeTruthy();
    expect(res.body.refreshToken).toBeTruthy();

    const dbUser = await Usuario.findOne({ email: baseUser.email }).select("+password");
    expect(dbUser).toBeTruthy();
    expect(dbUser.password).not.toBe(baseUser.password);
  });

  it("rechaza registro inválido y duplicado", async () => {
    const bad = await request(app).post("/api/auth/register").send({ nombre: "", email: "bad", password: "123" });
    expect(bad.status).toBe(400);

    await request(app).post("/api/auth/register").send(baseUser);
    const dup = await request(app).post("/api/auth/register").send(baseUser);
    expect(dup.status).toBe(409);
  });

  it("login exitoso y fallido con mensaje genérico", async () => {
    await request(app).post("/api/auth/register").send(baseUser);

    const ok = await request(app).post("/api/auth/login").send({ email: baseUser.email, password: baseUser.password });
    expect(ok.status).toBe(200);
    expect(ok.body.accessToken).toBeTruthy();

    const bad = await request(app).post("/api/auth/login").send({ email: baseUser.email, password: "WrongPassword1" });
    expect(bad.status).toBe(401);
    expect(bad.body.msg).toBe("Credenciales inválidas");

    const noUser = await request(app).post("/api/auth/login").send({ email: "noexiste@example.com", password: "WrongPassword1" });
    expect(noUser.status).toBe(401);
    expect(noUser.body.msg).toBe("Credenciales inválidas");
  });

  it("protege rutas sin token, token inválido y token revocado por logout", async () => {
    await request(app).post("/api/auth/register").send(baseUser);
    const login = await request(app).post("/api/auth/login").send({ email: baseUser.email, password: baseUser.password });
    const token = login.body.accessToken;

    const noAuth = await request(app).get("/api/auth/me");
    expect(noAuth.status).toBe(401);

    const badToken = await request(app).get("/api/auth/me").set("Authorization", "Bearer token.invalido.aqui");
    expect(badToken.status).toBe(401);

    const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    expect(me.status).toBe(200);

    const logout = await request(app).post("/api/auth/logout").set("Authorization", `Bearer ${token}`).send({});
    expect(logout.status).toBe(200);

    const afterLogout = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    expect(afterLogout.status).toBe(401);
  });

  it("refresh token rota y permite obtener nuevo access token", async () => {
    await request(app).post("/api/auth/register").send(baseUser);
    const login = await request(app).post("/api/auth/login").send({ email: baseUser.email, password: baseUser.password });
    const refreshToken = login.body.refreshToken;

    const refreshed = await request(app).post("/api/auth/refresh").send({ refreshToken });
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.accessToken).toBeTruthy();
    expect(refreshed.body.refreshToken).toBeTruthy();

    const oldReuse = await request(app).post("/api/auth/refresh").send({ refreshToken });
    expect(oldReuse.status).toBe(401);
  });
});
