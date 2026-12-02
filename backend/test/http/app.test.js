// Comportamento HTTP que não depende do banco: rodam sempre, sem configuração.
import { describe, expect, test } from "vitest";
import request from "supertest";
import app from "../../src/app.js";

describe("API sem banco", () => {
  test("health check responde ok", async () => {
    const res = await request(app).get("/");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  test("rota protegida sem token devolve 401", async () => {
    const res = await request(app).get("/api/ordens");
    expect(res.status).toBe(401);
  });

  test("token inválido devolve 401", async () => {
    const res = await request(app).get("/api/ordens").set("Authorization", "Bearer token-falso");
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("Sua sessão foi encerrada. Entre novamente.");
  });

  test("login com dados inválidos devolve 400 com os campos", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "nao-e-email" });
    expect(res.status).toBe(400);
    expect(res.body.detalhes).toHaveProperty("email");
    expect(res.body.detalhes).toHaveProperty("senha");
  });

  test("origem fora do CORS_ORIGIN é bloqueada", async () => {
    const res = await request(app).get("/").set("Origin", "https://site-estranho.com");
    expect(res.status).toBe(403);
  });
});
