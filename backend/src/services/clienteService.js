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

// O filtro de loja não alcança relações aninhadas: as OS da lixeira são tiradas aqui.
const ORDENS_ATIVAS = { where: { deletedAt: null } };

export async function buscarPorId(lojaId, id) {
  return buscarCliente(prismaDaLoja(lojaId), id, {
    include: { ordens: { ...ORDENS_ATIVAS, orderBy: { createdAt: "desc" }, take: 10 } },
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

// ----- Lixeira -----
// O cliente "excluído" continua no banco e pode ser restaurado.
// Pedir deletedAt explicitamente no where é o que faz o filtro de loja
// enxergar a lixeira (ver lib/prismaLoja.js).
const NA_LIXEIRA = { deletedAt: { not: null } };

export async function moverParaLixeira(lojaId, id, autorId) {
  const db = prismaDaLoja(lojaId);
  const cliente = await buscarCliente(db, id, {
    select: { _count: { select: { ordens: ORDENS_ATIVAS } } },
  });

  // Uma OS ativa precisa do cliente: ele só vai para a lixeira depois delas.
  const qtdOrdens = cliente._count.ordens;
  if (qtdOrdens > 0) {
    throw new ErroApp(
      409,
      `Este cliente possui ${qtdOrdens} ordem(ns) de serviço ativa(s) e não pode ir para a lixeira.`,
    );
  }

  await db.cliente.update({
    where: { id },
    data: { deletedAt: new Date(), excluidoPorId: autorId },
  });
}

export async function listarLixeira(lojaId, { paginacao }) {
  const db = prismaDaLoja(lojaId);
  const [clientes, total] = await db.$transaction([
    db.cliente.findMany({
      where: NA_LIXEIRA,
      include: { excluidoPor: { select: { nome: true } } },
      orderBy: [{ deletedAt: "desc" }, { id: "desc" }],
      skip: paginacao.skip,
      take: paginacao.take,
    }),
    db.cliente.count({ where: NA_LIXEIRA }),
  ]);
  return respostaPaginada(clientes, total, paginacao);
}

export async function restaurar(lojaId, id) {
  const db = prismaDaLoja(lojaId);
  const cliente = await db.cliente.findFirst({
    where: { id, ...NA_LIXEIRA },
    select: { id: true },
  });
  if (!cliente) throw new ErroApp(404, "Cliente não encontrado na lixeira.");
  return db.cliente.update({
    where: { id, ...NA_LIXEIRA },
    data: { deletedAt: null, excluidoPorId: null },
  });
}
