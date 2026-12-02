import { prismaDeTodasAsLojas as prisma } from "../lib/prismaLoja.js";
import { ErroApp } from "../lib/erros.js";
import { encerrarSessoesDaLoja } from "../lib/sessao.js";

// Gestão das lojas: só o SUPERADMIN acessa, por isso usa o acesso sem filtro de loja.
// Esse acesso também não esconde a lixeira: as contagens tiram os itens excluídos.
const ATIVOS = { deletedAt: null };
const CONTAGEM_DE_ATIVOS = { ordens: { where: ATIVOS }, clientes: { where: ATIVOS } };

export async function listar() {
  // Só o que a tabela mostra: o logo (base64) e os dados de cadastro ficam
  // no detalhe (buscarPorId), buscado ao editar.
  return prisma.loja.findMany({
    orderBy: { nome: "asc" },
    select: {
      id: true,
      nome: true,
      ativa: true,
      _count: { select: { ...CONTAGEM_DE_ATIVOS, users: true } },
    },
  });
}

export async function buscarPorId(id) {
  const loja = await prisma.loja.findUnique({
    where: { id },
    include: {
      users: {
        select: { id: true, nome: true, email: true, role: true, ativo: true, trocarSenha: true },
        orderBy: [{ ativo: "desc" }, { nome: "asc" }],
      },
      _count: { select: CONTAGEM_DE_ATIVOS },
    },
  });
  if (!loja) throw new ErroApp(404, "Loja não encontrada.");
  return loja;
}

export async function criar(dados) {
  return prisma.loja.create({ data: dados });
}

export async function atualizar(id, dados) {
  return prisma.$transaction(async (tx) => {
    // Desativar a loja encerra as sessões da equipe: reativar não as traz de volta.
    if (dados.ativa === false) await encerrarSessoesDaLoja(id, { db: tx });
    return tx.loja.update({ where: { id }, data: dados });
  });
}

// Painel consolidado: números de cada loja ativa e o total geral.
export async function resumoGeral() {
  const lojas = await prisma.loja.findMany({
    where: { ativa: true },
    select: { id: true, nome: true, _count: { select: CONTAGEM_DE_ATIVOS } },
    orderBy: { nome: "asc" },
  });

  const stats = await Promise.all(
    lojas.map(async (loja) => {
      const [porStatus, faturamento] = await Promise.all([
        prisma.ordemServico.groupBy({
          by: ["status"],
          where: { lojaId: loja.id, ...ATIVOS },
          _count: { _all: true },
        }),
        // Soma o total já com descontos, o mesmo valor impresso no comprovante.
        // OS na lixeira não entram no faturamento.
        prisma.ordemServico.aggregate({
          where: { lojaId: loja.id, status: "ENTREGUE", ...ATIVOS },
          _sum: { valorTotal: true },
        }),
      ]);
      return {
        ...loja,
        porStatus: Object.fromEntries(porStatus.map((item) => [item.status, item._count._all])),
        faturamentoTotal: Number(faturamento._sum.valorTotal ?? 0),
      };
    }),
  );

  const totais = stats.reduce(
    (soma, loja) => ({
      ordens: soma.ordens + loja._count.ordens,
      clientes: soma.clientes + loja._count.clientes,
      faturamento: soma.faturamento + loja.faturamentoTotal,
    }),
    { ordens: 0, clientes: 0, faturamento: 0 },
  );

  return { lojas: stats, totais };
}
