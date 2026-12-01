import { prismaDeTodasAsLojas as prisma } from "../lib/prismaLoja.js";
import { ErroApp } from "../lib/erros.js";
import { COLUNAS_DOS_PADROES, padroesDaLoja } from "../lib/padroesDaLoja.js";

// A loja não está entre os modelos filtrados por loja (ela é o próprio tenant),
// por isso o acesso direto, sempre com o id da loja da sessão.

export async function buscar(lojaId) {
  const loja = await prisma.loja.findUnique({ where: { id: lojaId }, select: COLUNAS_DOS_PADROES });
  if (!loja) throw new ErroApp(404, "Loja não encontrada.");
  return padroesDaLoja(loja);
}

export async function atualizar(lojaId, { garantiaMeses, termoGarantia, observacoes }) {
  const loja = await prisma.loja.update({
    where: { id: lojaId },
    data: {
      garantiaMesesPadrao: garantiaMeses,
      termoGarantiaPadrao: termoGarantia,
      observacoesPadrao: observacoes,
    },
    select: COLUNAS_DOS_PADROES,
  });
  return padroesDaLoja(loja);
}
