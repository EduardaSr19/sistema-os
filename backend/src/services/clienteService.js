import { prismaDaLoja } from "../lib/prismaLoja.js";
import { ErroApp } from "../lib/erros.js";
import { respostaPaginada } from "../lib/paginacao.js";

async function buscarCliente(db, id, opcoes = {}) {
  const cliente = await db.cliente.findFirst({ where: { id }, ...opcoes });
  if (!cliente) throw new ErroApp(404, "Cliente não encontrado.");
  return cliente;
}

export async function listar(lojaId, { busca, paginacao }) {
  const db = prismaDaLoja(lojaId);
  const where = busca
    ? {
        OR: [
          { nome: { contains: busca, mode: "insensitive" } },
          { telefone: { contains: busca, mode: "insensitive" } },
          { cpfCnpj: { contains: busca, mode: "insensitive" } },
        ],
      }
    : {};

  const [clientes, total] = await db.$transaction([
    db.cliente.findMany({
      where,
      // O id desempata clientes com o mesmo nome, para nenhum repetir ou sumir entre páginas.
      orderBy: [{ nome: "asc" }, { id: "asc" }],
      skip: paginacao.skip,
      take: paginacao.take,
    }),
    db.cliente.count({ where }),
  ]);
  return respostaPaginada(clientes, total, paginacao);
}

export async function buscarPorId(lojaId, id) {
  return buscarCliente(prismaDaLoja(lojaId), id, {
    include: { ordens: { orderBy: { createdAt: "desc" }, take: 10 } },
  });
}

export async function criar(lojaId, dados) {
  return prismaDaLoja(lojaId).cliente.create({ data: dados });
}

export async function atualizar(lojaId, id, dados) {
  const db = prismaDaLoja(lojaId);
  await buscarCliente(db, id);
  return db.cliente.update({ where: { id }, data: dados });
}

export async function remover(lojaId, id) {
  const db = prismaDaLoja(lojaId);
  const cliente = await buscarCliente(db, id, {
    select: { _count: { select: { ordens: true } } },
  });

  // As OS guardam o histórico do cliente, então ele não pode ser excluído enquanto tiver alguma.
  const qtdOrdens = cliente._count.ordens;
  if (qtdOrdens > 0) {
    throw new ErroApp(
      409,
      `Este cliente possui ${qtdOrdens} ordem(ns) de serviço e não pode ser excluído.`,
    );
  }

  await db.cliente.delete({ where: { id } });
}
