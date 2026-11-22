// Testes contra um banco PostgreSQL real, pela API (supertest).
// Rodam só com DATABASE_URL_TESTE definida (ex.: um banco vazio local ou da CI).
// Nunca aponte para o banco de produção: os testes criam e apagam dados.
// Cada execução cria as próprias lojas e, no fim, apaga só o que criou.
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { randomUUID } from "node:crypto";
import request from "supertest";
import app from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";
import { gerarToken } from "../../src/services/authService.js";

const temBanco = Boolean(process.env.DATABASE_URL_TESTE);

describe.skipIf(!temBanco)("API com banco", () => {
  const lojas = {};

  // Cria uma loja com um admin e um cliente, e devolve um "agente" já autenticado.
  async function criarLoja(nome) {
    const sufixo = randomUUID();
    const loja = await prisma.loja.create({ data: { nome: `${nome} ${sufixo}` } });
    const admin = await prisma.user.create({
      data: {
        nome: "Admin",
        email: `admin-${sufixo}@teste.local`,
        senha: "-",
        role: "ADMIN_LOJA",
        lojaId: loja.id,
      },
    });
    const cliente = await prisma.cliente.create({
      data: { nome: "Cliente", telefone: "11999990000", lojaId: loja.id },
    });
    const token = gerarToken(admin);
    const api = {
      get: (url) => request(app).get(url).set("Authorization", `Bearer ${token}`),
      post: (url, body) =>
        request(app).post(url).set("Authorization", `Bearer ${token}`).send(body),
      put: (url, body) => request(app).put(url).set("Authorization", `Bearer ${token}`).send(body),
      patch: (url, body) =>
        request(app).patch(url).set("Authorization", `Bearer ${token}`).send(body),
      delete: (url) => request(app).delete(url).set("Authorization", `Bearer ${token}`),
    };
    return { loja, cliente, api };
  }

  function novaOrdem(clienteId, extra = {}) {
    return { clienteId, marca: "Marca", modelo: "Modelo", defeitoRelatado: "Não liga", ...extra };
  }

  beforeAll(async () => {
    lojas.a = await criarLoja("Loja A");
    lojas.b = await criarLoja("Loja B");
    const res = await lojas.b.api.post("/api/ordens", novaOrdem(lojas.b.cliente.id));
    lojas.b.ordem = res.body;
  });

  afterAll(async () => {
    const lojaId = { in: Object.values(lojas).map((l) => l.loja.id) };
    await prisma.ordemServico.deleteMany({ where: { lojaId } });
    await prisma.cliente.deleteMany({ where: { lojaId } });
    await prisma.user.deleteMany({ where: { lojaId } });
    await prisma.loja.deleteMany({ where: { id: lojaId } });
    await prisma.$disconnect();
  });

  describe("isolamento entre lojas", () => {
    test("a lista de OS e de clientes só traz dados da própria loja", async () => {
      const ordens = await lojas.a.api.get("/api/ordens");
      const clientes = await lojas.a.api.get("/api/clientes");
      expect(ordens.body.itens.map((o) => o.id)).not.toContain(lojas.b.ordem.id);
      expect(clientes.body.itens.map((c) => c.id)).toEqual([lojas.a.cliente.id]);
    });

    test("não lê, edita, muda status nem exclui OS de outra loja", async () => {
      const url = `/api/ordens/${lojas.b.ordem.id}`;
      expect((await lojas.a.api.get(url)).status).toBe(404);
      expect((await lojas.a.api.put(url, { marca: "Invadida" })).status).toBe(404);
      expect((await lojas.a.api.patch(`${url}/status`, { status: "CANCELADA" })).status).toBe(404);
      expect((await lojas.a.api.delete(url)).status).toBe(404);
      expect((await lojas.a.api.get(`${url}/comprovante`)).status).toBe(404);

      const intacta = await prisma.ordemServico.findUnique({ where: { id: lojas.b.ordem.id } });
      expect(intacta).toMatchObject({ marca: "Marca", status: "ABERTA" });
    });

    test("não cria OS com cliente de outra loja", async () => {
      const res = await lojas.a.api.post("/api/ordens", novaOrdem(lojas.b.cliente.id));
      expect(res.status).toBe(400);
      expect(res.body.error).toBe("Cliente não encontrado nesta loja.");
    });

    test("não lê nem edita cliente de outra loja", async () => {
      const url = `/api/clientes/${lojas.b.cliente.id}`;
      expect((await lojas.a.api.get(url)).status).toBe(404);
      expect((await lojas.a.api.put(url, { nome: "Invadido" })).status).toBe(404);
    });
  });

  describe("ordens de serviço", () => {
    test("OS criadas ao mesmo tempo recebem números diferentes e em sequência", async () => {
      const respostas = await Promise.all(
        [1, 2, 3].map(() => lojas.a.api.post("/api/ordens", novaOrdem(lojas.a.cliente.id))),
      );
      const numeros = respostas.map((r) => r.body.numero).sort((x, y) => x - y);
      expect(numeros).toEqual([1, 2, 3]);
    });

    test("entregar grava a data e apaga a senha; reabrir limpa a data", async () => {
      const { body: ordem } = await lojas.a.api.post(
        "/api/ordens",
        novaOrdem(lojas.a.cliente.id, { senhaAparelho: "1234" }),
      );
      expect(ordem.senhaAparelho).toBe("1234");

      const url = `/api/ordens/${ordem.id}/status`;
      const entregue = await lojas.a.api.patch(url, { status: "ENTREGUE" });
      expect(entregue.body.dataEntrega).not.toBeNull();
      expect(entregue.body.senhaAparelho).toBeNull();

      const reaberta = await lojas.a.api.patch(url, { status: "EM_REPARO" });
      expect(reaberta.body.dataEntrega).toBeNull();
    });

    test("o total gravado desconta valor e percentual", async () => {
      const { body } = await lojas.a.api.post(
        "/api/ordens",
        novaOrdem(lojas.a.cliente.id, {
          valorMercadorias: 100,
          valorServicos: 100,
          descontoValor: 20,
          descontoPercentual: 10,
        }),
      );
      expect(Number(body.valorTotal)).toBe(160);
    });

    test("a lista é paginada", async () => {
      const res = await lojas.a.api.get("/api/ordens?porPagina=2&pagina=1");
      expect(res.body.itens).toHaveLength(2);
      expect(res.body.total).toBeGreaterThan(2);
      expect(res.body.totalPaginas).toBe(Math.ceil(res.body.total / 2));
    });
  });

  describe("clientes", () => {
    test("cliente com OS não pode ser excluído", async () => {
      const res = await lojas.a.api.delete(`/api/clientes/${lojas.a.cliente.id}`);
      expect(res.status).toBe(409);
    });
  });
});
