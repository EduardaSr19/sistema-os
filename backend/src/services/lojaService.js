import bcrypt from "bcryptjs";
import { prismaDeTodasAsLojas as prisma } from "../lib/prismaLoja.js";
import { ErroApp } from "../lib/erros.js";

// Gestão das lojas: só o SUPERADMIN acessa, por isso usa o acesso sem filtro de loja.

export async function listar() {
  // Só o que a tabela mostra: o logo (base64) e os dados de cadastro ficam
  // no detalhe (buscarPorId), buscado ao editar.
  return prisma.loja.findMany({
    orderBy: { nome: "asc" },
    select: {
      id: true,
      nome: true,
      ativa: true,
      _count: { select: { ordens: true, clientes: true, users: true } },
    },
  });
}

export async function buscarPorId(id) {
  const loja = await prisma.loja.findUnique({
    where: { id },
    include: {
      users: { select: { id: true, nome: true, email: true, role: true } },
      _count: { select: { ordens: true, clientes: true } },
    },
  });
  if (!loja) throw new ErroApp(404, "Loja não encontrada.");
  return loja;
}

export async function criar(dados) {
  return prisma.loja.create({ data: dados });
}

export async function atualizar(id, dados) {
  return prisma.loja.update({ where: { id }, data: dados });
}

// Adiciona um usuário (ADMIN_LOJA ou TECNICO) a uma loja.
export async function criarUsuario(lojaId, { nome, email, senha, role }) {
  const hash = await bcrypt.hash(senha, 12);
  const { senha: _, ...usuario } = await prisma.user.create({
    data: { nome, email, senha: hash, role, lojaId },
  });
  return usuario;
}

// Painel consolidado: números de cada loja ativa e o total geral.
export async function resumoGeral() {
  const lojas = await prisma.loja.findMany({
    where: { ativa: true },
    select: { id: true, nome: true, _count: { select: { ordens: true, clientes: true } } },
    orderBy: { nome: "asc" },
  });

  const stats = await Promise.all(
    lojas.map(async (loja) => {
      const [porStatus, faturamento] = await Promise.all([
        prisma.ordemServico.groupBy({
          by: ["status"],
          where: { lojaId: loja.id },
          _count: { _all: true },
        }),
        // Soma o total já com descontos, o mesmo valor impresso no comprovante.
        prisma.ordemServico.aggregate({
          where: { lojaId: loja.id, status: "ENTREGUE" },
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
