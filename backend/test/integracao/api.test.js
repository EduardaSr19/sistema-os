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

  // Cliente HTTP já autenticado como o usuário informado.
  function agente(usuario) {
    const autenticar = (req) => req.set("Authorization", `Bearer ${gerarToken(usuario)}`);
    return {
      get: (url) => autenticar(request(app).get(url)),
      post: (url, body) => autenticar(request(app).post(url)).send(body),
      put: (url, body) => autenticar(request(app).put(url)).send(body),
      patch: (url, body) => autenticar(request(app).patch(url)).send(body),
      delete: (url) => autenticar(request(app).delete(url)),
    };
  }

  // Cria uma loja com um admin, um técnico e um cliente.
  // api = agente do admin; apiTecnico = agente do técnico.
  async function criarLoja(nome) {
    const sufixo = randomUUID();
    const loja = await prisma.loja.create({ data: { nome: `${nome} ${sufixo}` } });
    const criarUsuario = (role, nomeUsuario) =>
      prisma.user.create({
        data: {
          nome: nomeUsuario,
          email: `${role}-${sufixo}@teste.local`,
          senha: "-",
          role,
          lojaId: loja.id,
        },
      });
    const admin = await criarUsuario("ADMIN_LOJA", "Admin");
    const tecnico = await criarUsuario("TECNICO", "Técnico");
    const cliente = await prisma.cliente.create({
      data: { nome: "Cliente", telefone: "11999990000", lojaId: loja.id },
    });
    return { loja, cliente, api: agente(admin), apiTecnico: agente(tecnico) };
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
      expect(intacta).toMatchObject({ marca: "Marca", status: "ABERTA", deletedAt: null });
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

  describe("histórico de status", () => {
    const resumir = (historico) =>
      historico.map((h) => [h.statusAnterior, h.statusNovo, h.usuario?.nome]);

    test("registra a criação e cada troca de status, com quem fez", async () => {
      const { body: ordem } = await lojas.a.api.post("/api/ordens", novaOrdem(lojas.a.cliente.id));
      await lojas.a.api.patch(`/api/ordens/${ordem.id}/status`, { status: "EM_ANALISE" });
      await lojas.a.api.put(`/api/ordens/${ordem.id}`, {
        status: "EM_REPARO",
        laudoTecnico: "Tela",
      });

      const { body: historico } = await lojas.a.api.get(`/api/ordens/${ordem.id}/historico`);
      expect(resumir(historico)).toEqual([
        [null, "ABERTA", "Admin"],
        ["ABERTA", "EM_ANALISE", "Admin"],
        ["EM_ANALISE", "EM_REPARO", "Admin"],
      ]);
      expect(historico[0].createdAt).toBeTruthy();
    });

    test("editar sem mudar o status, ou repetir o mesmo status, não gera registro", async () => {
      const { body: ordem } = await lojas.a.api.post("/api/ordens", novaOrdem(lojas.a.cliente.id));
      await lojas.a.api.put(`/api/ordens/${ordem.id}`, { laudoTecnico: "Sem defeito" });
      await lojas.a.api.patch(`/api/ordens/${ordem.id}/status`, { status: "ABERTA" });

      const { body: historico } = await lojas.a.api.get(`/api/ordens/${ordem.id}/historico`);
      expect(resumir(historico)).toEqual([[null, "ABERTA", "Admin"]]);
    });

    test("uma troca recusada não deixa registro pela metade", async () => {
      const { body: ordem } = await lojas.a.api.post("/api/ordens", novaOrdem(lojas.a.cliente.id));
      const res = await lojas.a.api.put(`/api/ordens/${ordem.id}`, {
        status: "EM_REPARO",
        clienteId: lojas.b.cliente.id, // cliente de outra loja: a edição inteira é recusada
      });
      expect(res.status).toBe(400);

      const { body: historico } = await lojas.a.api.get(`/api/ordens/${ordem.id}/historico`);
      expect(historico).toHaveLength(1);
    });

    test("trocas simultâneas mantêm o histórico coerente", async () => {
      const { body: ordem } = await lojas.a.api.post("/api/ordens", novaOrdem(lojas.a.cliente.id));
      const destinos = ["EM_ANALISE", "APROVADA", "EM_REPARO", "CONCLUIDA", "CANCELADA"];
      const respostas = await Promise.all(
        destinos.map((status) => lojas.a.api.patch(`/api/ordens/${ordem.id}/status`, { status })),
      );
      // Cada troca é aceita ou recusada por conflito (409), nunca gravada pela metade.
      const aceitas = respostas.filter((r) => r.status === 200);
      expect(respostas.every((r) => [200, 409].includes(r.status))).toBe(true);

      const { body: historico } = await lojas.a.api.get(`/api/ordens/${ordem.id}/historico`);
      expect(historico).toHaveLength(1 + aceitas.length);
      // Corrente sem buracos: cada registro parte de onde o anterior parou.
      historico.slice(1).forEach((registro, i) => {
        expect(registro.statusAnterior).toBe(historico[i].statusNovo);
      });
      const { body: atual } = await lojas.a.api.get(`/api/ordens/${ordem.id}`);
      expect(atual.status).toBe(historico.at(-1).statusNovo);
    });

    test("não mostra o histórico de OS de outra loja", async () => {
      const res = await lojas.a.api.get(`/api/ordens/${lojas.b.ordem.id}/historico`);
      expect(res.status).toBe(404);
    });
  });

  describe("lixeira", () => {
    // Cliente novo por teste, para não depender das OS criadas nos testes anteriores.
    async function novoCliente() {
      const { body } = await lojas.a.api.post("/api/clientes", {
        nome: "Cliente da lixeira",
        telefone: "11988887777",
      });
      return body;
    }

    test("OS na lixeira some da lista, do detalhe e do painel, mas não é apagada", async () => {
      const cliente = await novoCliente();
      const { body: ordem } = await lojas.a.api.post("/api/ordens", novaOrdem(cliente.id));
      const totalAntes = (await lojas.a.api.get("/api/ordens/resumo")).body.total;

      expect((await lojas.a.api.delete(`/api/ordens/${ordem.id}`)).status).toBe(204);

      const lista = await lojas.a.api.get("/api/ordens?porPagina=100");
      expect(lista.body.itens.map((o) => o.id)).not.toContain(ordem.id);
      expect((await lojas.a.api.get(`/api/ordens/${ordem.id}`)).status).toBe(404);
      expect((await lojas.a.api.get("/api/ordens/resumo")).body.total).toBe(totalAntes - 1);

      const noBanco = await prisma.ordemServico.findUnique({ where: { id: ordem.id } });
      expect(noBanco.deletedAt).not.toBeNull();
      expect(await prisma.historicoOS.count({ where: { ordemId: ordem.id } })).toBe(1);
    });

    test("a lixeira mostra quem excluiu, e restaurar devolve a OS", async () => {
      const cliente = await novoCliente();
      const { body: ordem } = await lojas.a.api.post("/api/ordens", novaOrdem(cliente.id));
      await lojas.a.api.delete(`/api/ordens/${ordem.id}`);

      const lixeira = await lojas.a.api.get("/api/ordens/lixeira");
      const naLixeira = lixeira.body.itens.find((o) => o.id === ordem.id);
      expect(naLixeira).toMatchObject({ excluidoPor: { nome: "Admin" } });
      expect(naLixeira.deletedAt).toBeTruthy();

      expect((await lojas.a.api.post(`/api/ordens/${ordem.id}/restaurar`)).status).toBe(200);
      expect((await lojas.a.api.get(`/api/ordens/${ordem.id}`)).status).toBe(200);
      const depois = await lojas.a.api.get("/api/ordens/lixeira");
      expect(depois.body.itens.map((o) => o.id)).not.toContain(ordem.id);
    });

    test("cliente só vai para a lixeira sem OS ativas; a OS só volta com o cliente ativo", async () => {
      const cliente = await novoCliente();
      const { body: ordem } = await lojas.a.api.post("/api/ordens", novaOrdem(cliente.id));

      expect((await lojas.a.api.delete(`/api/clientes/${cliente.id}`)).status).toBe(409);

      await lojas.a.api.delete(`/api/ordens/${ordem.id}`);
      expect((await lojas.a.api.delete(`/api/clientes/${cliente.id}`)).status).toBe(204);

      const busca = await lojas.a.api.get("/api/clientes?busca=lixeira&porPagina=100");
      expect(busca.body.itens.map((c) => c.id)).not.toContain(cliente.id);
      // Cliente na lixeira não pode ser usado numa OS nova.
      expect((await lojas.a.api.post("/api/ordens", novaOrdem(cliente.id))).status).toBe(400);

      const restaurarOrdem = await lojas.a.api.post(`/api/ordens/${ordem.id}/restaurar`);
      expect(restaurarOrdem.status).toBe(409);
      expect(restaurarOrdem.body.error).toMatch(/Restaure o cliente primeiro/);

      expect((await lojas.a.api.post(`/api/clientes/${cliente.id}/restaurar`)).status).toBe(200);
      expect((await lojas.a.api.post(`/api/ordens/${ordem.id}/restaurar`)).status).toBe(200);
    });

    test("só o admin usa a lixeira", async () => {
      const cliente = await novoCliente();
      const { body: ordem } = await lojas.a.api.post("/api/ordens", novaOrdem(cliente.id));
      expect((await lojas.a.apiTecnico.delete(`/api/ordens/${ordem.id}`)).status).toBe(403);
      expect((await lojas.a.apiTecnico.get("/api/ordens/lixeira")).status).toBe(403);
      expect((await lojas.a.apiTecnico.get("/api/clientes/lixeira")).status).toBe(403);
      expect((await lojas.a.apiTecnico.post(`/api/ordens/${ordem.id}/restaurar`)).status).toBe(403);
    });

    test("não vê nem restaura a lixeira de outra loja", async () => {
      const { body: ordemB } = await lojas.b.api.post("/api/ordens", novaOrdem(lojas.b.cliente.id));
      await lojas.b.api.delete(`/api/ordens/${ordemB.id}`);

      const lixeiraA = await lojas.a.api.get("/api/ordens/lixeira?porPagina=100");
      expect(lixeiraA.body.itens.map((o) => o.id)).not.toContain(ordemB.id);
      expect((await lojas.a.api.post(`/api/ordens/${ordemB.id}/restaurar`)).status).toBe(404);
    });
  });
});
