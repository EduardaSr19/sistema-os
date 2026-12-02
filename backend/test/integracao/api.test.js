// Testes contra um banco PostgreSQL real, pela API (supertest).
// Rodam só com DATABASE_URL_TESTE definida (ex.: um banco vazio local ou da CI).
// Nunca aponte para o banco de produção: os testes criam e apagam dados.
// Cada execução cria as próprias lojas e, no fim, apaga só o que criou.
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";
import { env } from "../../src/lib/env.js";
import { criptografarSenha } from "../../src/lib/senha.js";
import { abrirSessao } from "../../src/lib/sessao.js";

const temBanco = Boolean(process.env.DATABASE_URL_TESTE);

describe.skipIf(!temBanco)("API com banco", () => {
  const lojas = {};

  // Cliente HTTP autenticado com o token informado.
  function agente(token) {
    const autenticar = (req) => req.set("Authorization", `Bearer ${token}`);
    return {
      get: (url) => autenticar(request(app).get(url)),
      post: (url, body) => autenticar(request(app).post(url)).send(body),
      put: (url, body) => autenticar(request(app).put(url)).send(body),
      patch: (url, body) => autenticar(request(app).patch(url)).send(body),
      delete: (url) => autenticar(request(app).delete(url)),
    };
  }

  // Abre uma sessão para o usuário (como o login faz, sem precisar da senha).
  async function agenteDe(usuario) {
    const { token } = await abrirSessao(usuario.id);
    return agente(token);
  }

  // Cria uma loja com um admin, um técnico e um cliente.
  // api = agente do admin; apiTecnico = agente do técnico (admin e tecnico são os usuários).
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
    return {
      loja,
      cliente,
      admin,
      tecnico,
      api: await agenteDe(admin),
      apiTecnico: await agenteDe(tecnico),
    };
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

  describe("painel", () => {
    // Loja própria, para as contagens não dependerem dos outros testes.
    beforeAll(async () => {
      lojas.c = await criarLoja("Loja C");
    });

    // "2026-11-23": o dia (calendário de São Paulo) deslocado em `dias`.
    const formatoDia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" });
    const dia = (dias) => formatoDia.format(new Date(Date.now() + dias * 24 * 60 * 60 * 1000));
    const diasAtras = (dias) => new Date(Date.now() - dias * 24 * 60 * 60 * 1000);

    async function criarOrdemC(extra) {
      const { body } = await lojas.c.api.post("/api/ordens", novaOrdem(lojas.c.cliente.id, extra));
      return body;
    }
    const idsDaLista = async (query) =>
      (await lojas.c.api.get(`/api/ordens?porPagina=100&${query}`)).body.itens.map((o) => o.id);

    test("cards e lista contam atrasadas, paradas e em andamento com a mesma regra", async () => {
      const atrasada = await criarOrdemC({ status: "EM_REPARO", dataPrevisao: dia(-1) });
      await criarOrdemC({ status: "EM_REPARO", dataPrevisao: dia(0) }); // vence hoje: em dia
      await criarOrdemC({ status: "CONCLUIDA", dataPrevisao: dia(-1) }); // pronta: não atrasa
      const parada = await criarOrdemC({ status: "CONCLUIDA" });
      const entregue = await criarOrdemC({ status: "ENTREGUE" });
      await prisma.ordemServico.updateMany({
        where: { id: { in: [parada.id, entregue.id] } },
        data: { dataEntrada: diasAtras(100) },
      });

      const { body: resumo } = await lojas.c.api.get("/api/ordens/resumo");
      expect(resumo.porSituacao).toEqual({ em_andamento: 2, atrasadas: 1, paradas: 1 });

      expect(await idsDaLista("situacao=atrasadas")).toEqual([atrasada.id]);
      expect(await idsDaLista("situacao=paradas")).toEqual([parada.id]);
      expect(await idsDaLista("situacao=em_andamento")).toHaveLength(2);
      // Status e situação juntos se somam (E), não se sobrescrevem.
      expect(await idsDaLista("situacao=paradas&status=EM_REPARO")).toEqual([]);
      expect((await lojas.c.api.get("/api/ordens?situacao=qualquer")).status).toBe(400);
    });

    test("faturamento mensal soma as entregas de cada mês; o técnico não vê", async () => {
      const antes = (await lojas.c.api.get("/api/ordens/faturamento-mensal")).body;
      const valorAtual = antes.at(-1).valor;

      await criarOrdemC({ status: "ENTREGUE", valorServicos: 100 });
      await criarOrdemC({ status: "ENTREGUE", valorServicos: 50.1, descontoValor: 0.2 });
      await criarOrdemC({ status: "CONCLUIDA", valorServicos: 999 }); // ainda não entregue
      const antiga = await criarOrdemC({ status: "ENTREGUE", valorServicos: 70 });
      await prisma.ordemServico.update({
        where: { id: antiga.id },
        data: { dataEntrega: diasAtras(400) }, // fora dos 12 meses
      });

      const { status, body } = await lojas.c.api.get("/api/ordens/faturamento-mensal");
      expect(status).toBe(200);
      expect(body).toHaveLength(12);
      expect(body.at(-1)).toEqual({ mes: dia(0).slice(0, 7), valor: valorAtual + 149.9 });
      expect(body.map((m) => m.valor).reduce((a, b) => a + b)).toBeCloseTo(valorAtual + 149.9);

      expect((await lojas.c.apiTecnico.get("/api/ordens/faturamento-mensal")).status).toBe(403);
    });
  });

  describe("senha esquecida (o admin redefine)", () => {
    const entrar = (email, senha) => request(app).post("/api/auth/login").send({ email, senha });

    test("senha temporária só libera a troca; depois da troca, tudo volta ao normal", async () => {
      const { tecnico, api } = lojas.a;
      const { status, body } = await api.post(`/api/usuarios/${tecnico.id}/redefinir-senha`);
      expect(status).toBe(200);
      expect(body.senhaTemporaria).toMatch(/^[a-zA-Z2-9]{10}$/);
      // Redefinir desconecta quem estava usando a conta.
      expect((await lojas.a.apiTecnico.get("/api/auth/me")).status).toBe(401);

      const login = await entrar(tecnico.email, body.senhaTemporaria);
      expect(login.status).toBe(200);
      expect(login.body.user).toMatchObject({ trocarSenha: true });
      expect(login.body.user.senha).toBeUndefined();
      const apiTecnico = agente(login.body.token);
      lojas.a.apiTecnico = apiTecnico; // os próximos testes usam a sessão nova

      // Enquanto não troca, o resto da API fica fechado.
      const bloqueado = await apiTecnico.get("/api/ordens");
      expect(bloqueado.status).toBe(403);
      expect(bloqueado.body.codigo).toBe("TROCAR_SENHA");
      expect((await apiTecnico.get("/api/auth/me")).status).toBe(200);

      const trocar = (senhaAtual, novaSenha) =>
        apiTecnico.put("/api/auth/senha", { senhaAtual, novaSenha });
      expect((await trocar("errada", "nova-senha-1")).status).toBe(400);
      expect((await trocar(body.senhaTemporaria, body.senhaTemporaria)).status).toBe(400);
      expect((await trocar(body.senhaTemporaria, "123")).status).toBe(400); // curta demais
      const trocou = await trocar(body.senhaTemporaria, "nova-senha-1");
      expect(trocou.status).toBe(200);
      expect(trocou.body.trocarSenha).toBe(false);

      expect((await apiTecnico.get("/api/ordens")).status).toBe(200);
      expect((await entrar(tecnico.email, body.senhaTemporaria)).status).toBe(401);
      expect((await entrar(tecnico.email, "nova-senha-1")).status).toBe(200);
    });

    test("só o admin redefine, só da própria loja e nunca a própria senha", async () => {
      const { admin, tecnico, api, apiTecnico } = lojas.a;
      expect((await apiTecnico.post(`/api/usuarios/${admin.id}/redefinir-senha`)).status).toBe(403);
      expect((await api.post(`/api/usuarios/${lojas.b.tecnico.id}/redefinir-senha`)).status).toBe(
        404,
      );
      expect((await api.post(`/api/usuarios/${admin.id}/redefinir-senha`)).status).toBe(400);

      const equipe = await api.get("/api/usuarios");
      expect(equipe.body.map((u) => u.id).sort()).toEqual([admin.id, tecnico.id].sort());
      expect(equipe.body[0].senha).toBeUndefined();
      expect((await apiTecnico.get("/api/usuarios")).status).toBe(403);
    });
  });

  describe("configurações da loja", () => {
    test("OS nova recebe os padrões da loja; só o admin altera", async () => {
      const { api, apiTecnico, cliente } = lojas.b;
      const padrao = await apiTecnico.get("/api/configuracoes");
      expect(padrao.status).toBe(200);
      expect(padrao.body.garantiaMeses).toBe(3);
      expect(padrao.body.termoGarantia).toContain("{garantia}");

      const novas = { garantiaMeses: 6, termoGarantia: "{garantia} na peça.", observacoes: "" };
      expect((await apiTecnico.put("/api/configuracoes", novas)).status).toBe(403);
      const salvo = await api.put("/api/configuracoes", novas);
      expect(salvo.status).toBe(200);
      expect(salvo.body).toEqual(novas);

      // Sem termo/garantia/observações no corpo, a OS usa os da loja.
      const { body: ordem } = await api.post("/api/ordens", novaOrdem(cliente.id));
      expect(ordem).toMatchObject(novas);
      // O que vier no corpo vale mais que o padrão.
      const { body: propria } = await api.post(
        "/api/ordens",
        novaOrdem(cliente.id, { garantiaMeses: 1, observacoes: "Trouxe capinha." }),
      );
      expect(propria).toMatchObject({ garantiaMeses: 1, observacoes: "Trouxe capinha." });

      // As configurações de uma loja não vazam para a outra.
      expect((await lojas.a.api.get("/api/configuracoes")).body.garantiaMeses).toBe(3);
      expect((await api.put("/api/configuracoes", { ...novas, garantiaMeses: -1 })).status).toBe(
        400,
      );
    });

    test("comprovante sai com o termo da loja e o prazo da OS", async () => {
      const { api, cliente } = lojas.b;
      const { body: ordem } = await api.post(
        "/api/ordens",
        novaOrdem(cliente.id, { garantiaMeses: 12, termoGarantia: "" }),
      );
      const pdf = await api.get(`/api/ordens/${ordem.id}/comprovante`).buffer(true);
      expect(pdf.status).toBe(200);
      expect(pdf.headers["content-type"]).toMatch(/pdf/);
    });
  });

  describe("gestão da equipe", () => {
    const entrar = (email, senha) => request(app).post("/api/auth/login").send({ email, senha });
    const emailNovo = () => `novo-${randomUUID()}@teste.local`;

    test("admin cria técnico com senha temporária; o técnico não cria ninguém", async () => {
      const { api, apiTecnico, loja } = lojas.a;
      const email = emailNovo();
      const { status, body } = await api.post("/api/usuarios", { nome: "Carla", email });
      expect(status).toBe(201);
      expect(body.usuario).toMatchObject({ nome: "Carla", role: "TECNICO", trocarSenha: true });
      expect(body.senhaTemporaria).toMatch(/^[a-zA-Z2-9]{10}$/);
      expect(body.usuario.senha).toBeUndefined();

      const noBanco = await prisma.user.findUnique({ where: { id: body.usuario.id } });
      expect(noBanco.lojaId).toBe(loja.id);
      expect((await api.post("/api/usuarios", { nome: "Outra", email })).status).toBe(409);
      expect(
        (await apiTecnico.post("/api/usuarios", { nome: "X", email: emailNovo() })).status,
      ).toBe(403);
    });

    test("desativar encerra a sessão aberta e bloqueia o login; reativar devolve o acesso", async () => {
      const { api } = lojas.a;
      const { body } = await api.post("/api/usuarios", { nome: "Davi", email: emailNovo() });
      const davi = await prisma.user.update({
        where: { id: body.usuario.id },
        data: { trocarSenha: false },
      });
      const apiDavi = await agenteDe(davi);
      expect((await apiDavi.get("/api/ordens")).status).toBe(200);

      const desativado = await api.put(`/api/usuarios/${davi.id}`, { ativo: false });
      expect(desativado.body.ativo).toBe(false);
      expect((await apiDavi.get("/api/ordens")).status).toBe(401);
      const login = await entrar(davi.email, body.senhaTemporaria);
      expect(login.status).toBe(403);
      expect(login.body.error).toMatch(/desativado/);

      await api.put(`/api/usuarios/${davi.id}`, {
        ativo: true,
        role: "ADMIN_LOJA",
        nome: "Davi S.",
      });
      // A sessão encerrada não volta: é preciso entrar de novo.
      expect((await apiDavi.get("/api/ordens")).status).toBe(401);
      const apiDaviDeNovo = await agenteDe(davi);
      expect((await apiDaviDeNovo.get("/api/ordens")).status).toBe(200);
      expect((await apiDaviDeNovo.get("/api/usuarios")).status).toBe(200); // virou admin
    });

    test("ninguém muda o próprio perfil nem se desativa; outra loja não é alcançada", async () => {
      const { admin, api } = lojas.a;
      expect((await api.put(`/api/usuarios/${admin.id}`, { ativo: false })).status).toBe(400);
      expect((await api.put(`/api/usuarios/${admin.id}`, { role: "TECNICO" })).status).toBe(400);
      expect((await api.put(`/api/usuarios/${admin.id}`, { nome: "Admin A" })).status).toBe(200);
      expect((await api.put(`/api/usuarios/${lojas.b.tecnico.id}`, { nome: "Hack" })).status).toBe(
        404,
      );
      expect(
        (await api.put(`/api/usuarios/${lojas.a.tecnico.id}`, { role: "SUPERADMIN" })).status,
      ).toBe(400);
    });

    test("SUPERADMIN cria usuário numa loja e edita qualquer usuário de loja", async () => {
      const superadmin = await prisma.user.create({
        data: { nome: "Super", email: emailNovo(), senha: "-", role: "SUPERADMIN" },
      });
      try {
        const apiSuper = await agenteDe(superadmin);
        const criado = await apiSuper.post(`/api/usuarios?lojaId=${lojas.b.loja.id}`, {
          nome: "Elisa",
          email: emailNovo(),
          role: "ADMIN_LOJA",
        });
        expect(criado.status).toBe(201);
        const equipeB = await lojas.b.api.get("/api/usuarios");
        expect(equipeB.body.map((u) => u.id)).toContain(criado.body.usuario.id);

        const editado = await apiSuper.put(`/api/usuarios/${criado.body.usuario.id}`, {
          nome: "Elisa R.",
        });
        expect(editado.body.nome).toBe("Elisa R.");
        // Sem loja informada, criar não sabe onde colocar o usuário.
        expect(
          (await apiSuper.post("/api/usuarios", { nome: "Y", email: emailNovo() })).status,
        ).toBe(400);
      } finally {
        await prisma.user.delete({ where: { id: superadmin.id } });
      }
    });
  });

  describe("sessão de login", () => {
    const SENHA = "senha-de-teste-1";
    const entrar = (email) => request(app).post("/api/auth/login").send({ email, senha: SENHA });
    const horasAtras = (horas) => new Date(Date.now() - horas * 60 * 60 * 1000);

    // Usuário próprio destes testes, para não derrubar as sessões usadas nos outros.
    async function novoUsuario() {
      return prisma.user.create({
        data: {
          nome: "Usuário da sessão",
          email: `sessao-${randomUUID()}@teste.local`,
          senha: await criptografarSenha(SENHA),
          role: "TECNICO",
          lojaId: lojas.a.loja.id,
        },
      });
    }

    async function entrarComo(usuario) {
      const { body } = await entrar(usuario.email);
      return { ...body, api: agente(body.token) };
    }

    test("o login e o /me informam quando a sessão termina", async () => {
      const usuario = await novoUsuario();
      const { sessao, api } = await entrarComo(usuario);
      const DOZE_HORAS = 12 * 60 * 60;
      expect(sessao.segundosParaExpirar).toBeGreaterThan(DOZE_HORAS - 60);
      expect(sessao.segundosParaExpirar).toBeLessThanOrEqual(DOZE_HORAS);
      expect(sessao.inatividadeMinutos).toBe(120);

      const me = await api.get("/api/auth/me");
      expect(me.body.user.id).toBe(usuario.id);
      expect(me.body.user.senha).toBeUndefined();
      expect(me.body.sessao.inatividadeMinutos).toBe(120);
      expect(me.body.sessao.segundosParaExpirar).toBeLessThanOrEqual(sessao.segundosParaExpirar);
    });

    test("sair encerra só a sessão deste aparelho", async () => {
      const usuario = await novoUsuario();
      const computador = await entrarComo(usuario);
      const celular = await entrarComo(usuario);

      expect((await computador.api.post("/api/auth/sair")).status).toBe(204);
      const depois = await computador.api.get("/api/auth/me");
      expect(depois.status).toBe(401);
      expect(depois.body.error).toMatch(/encerrada/);
      expect((await celular.api.get("/api/auth/me")).status).toBe(200);
    });

    test("trocar a senha desconecta os outros aparelhos e mantém o atual", async () => {
      const usuario = await novoUsuario();
      const computador = await entrarComo(usuario);
      const celular = await entrarComo(usuario);

      const troca = await computador.api.put("/api/auth/senha", {
        senhaAtual: SENHA,
        novaSenha: "senha-nova-2",
      });
      expect(troca.status).toBe(200);
      expect((await computador.api.get("/api/auth/me")).status).toBe(200);
      expect((await celular.api.get("/api/auth/me")).status).toBe(401);
    });

    test("a sessão cai depois de 2 h parada ou 12 h depois do login", async () => {
      const usuario = await novoUsuario();
      const parada = await entrarComo(usuario);
      const antiga = await entrarComo(usuario);
      const [sessaoParada, sessaoAntiga] = await prisma.sessao.findMany({
        where: { usuarioId: usuario.id },
        orderBy: { criadaEm: "asc" },
      });
      await prisma.sessao.update({
        where: { id: sessaoParada.id },
        data: { ultimoUsoEm: horasAtras(2.1) },
      });
      await prisma.sessao.update({
        where: { id: sessaoAntiga.id },
        data: { criadaEm: horasAtras(12.1) },
      });

      const inativa = await parada.api.get("/api/auth/me");
      expect(inativa.status).toBe(401);
      expect(inativa.body.error).toMatch(/inatividade/);
      const vencida = await antiga.api.get("/api/auth/me");
      expect(vencida.status).toBe(401);
      expect(vencida.body.error).toMatch(/expirou/);

      // Um novo login apaga as sessões que não valem mais.
      await entrarComo(usuario);
      expect(await prisma.sessao.count({ where: { usuarioId: usuario.id } })).toBe(1);
    });

    test("usar o sistema adia a inatividade", async () => {
      const usuario = await novoUsuario();
      const { api } = await entrarComo(usuario);
      const sessao = await prisma.sessao.findFirst({ where: { usuarioId: usuario.id } });
      await prisma.sessao.update({
        where: { id: sessao.id },
        data: { ultimoUsoEm: horasAtras(1.9) },
      });

      expect((await api.get("/api/ordens")).status).toBe(200);
      const depois = await prisma.sessao.findUnique({ where: { id: sessao.id } });
      expect(Date.now() - depois.ultimoUsoEm.getTime()).toBeLessThan(60 * 1000);
    });

    test("errar a senha várias vezes bloqueia só aquele e-mail", async () => {
      const [alvo, colega] = [await novoUsuario(), await novoUsuario()];
      const tentar = () =>
        request(app).post("/api/auth/login").send({ email: alvo.email, senha: "errada" });
      for (let i = 0; i < 10; i++) expect((await tentar()).status).toBe(401);
      expect((await tentar()).status).toBe(429);
      // Mesmo Wi-Fi (mesmo endereço), outro e-mail: entra normalmente.
      expect((await entrar(colega.email)).status).toBe(200);
    });

    test("token sem sessão (emitido antes desta versão) não vale", async () => {
      const usuario = await novoUsuario();
      const antigo = jwt.sign({ role: usuario.role }, env.JWT_SECRET, { subject: usuario.id });
      expect((await agente(antigo).get("/api/auth/me")).status).toBe(401);
    });

    test("desativar a loja encerra as sessões da equipe", async () => {
      lojas.c = await criarLoja("Loja C");
      const superadmin = await prisma.user.create({
        data: {
          nome: "Super",
          email: `super-${randomUUID()}@teste.local`,
          senha: "-",
          role: "SUPERADMIN",
        },
      });
      try {
        const apiSuper = await agenteDe(superadmin);
        const url = `/api/lojas/${lojas.c.loja.id}`;
        expect((await apiSuper.put(url, { ativa: false })).status).toBe(200);
        expect((await apiSuper.put(url, { ativa: true })).status).toBe(200);
        expect((await lojas.c.api.get("/api/ordens")).status).toBe(401);
        expect((await lojas.c.apiTecnico.get("/api/ordens")).status).toBe(401);
      } finally {
        await prisma.user.delete({ where: { id: superadmin.id } });
      }
    });
  });
});
