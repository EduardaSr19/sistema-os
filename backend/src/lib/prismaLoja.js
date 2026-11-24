import { prisma } from "./prisma.js";

// Modelos que pertencem a uma loja (têm a coluna lojaId).
const MODELOS_DA_LOJA = ["cliente", "ordemServico", "user", "historicoOS"];

// Modelos com lixeira: "excluir" só preenche deletedAt, e o item some das consultas.
const MODELOS_COM_LIXEIRA = new Set(["cliente", "ordemServico"]);

const OPERACOES_DE_LEITURA_E_ESCRITA = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "count",
  "aggregate",
  "groupBy",
  "update",
  "updateMany",
  "delete",
  "deleteMany",
]);
const OPERACOES_DE_CRIACAO = new Set(["create", "createMany", "createManyAndReturn"]);
const OPERACOES_DE_EXCLUSAO = new Set(["delete", "deleteMany"]);

function filtrarWhere(modelo, where = {}, lojaId) {
  const filtrado = { ...where, lojaId };
  // Fora da lixeira, a não ser que a consulta fale de deletedAt (ex.: listar a lixeira).
  if (MODELOS_COM_LIXEIRA.has(modelo) && !("deletedAt" in filtrado)) {
    filtrado.deletedAt = null;
  }
  return filtrado;
}

// Prende a operação à loja: o lojaId entra no where (leitura, edição e exclusão)
// ou no data (criação). Sobrescreve qualquer lojaId vindo de quem chamou, então
// não há como consultar outra loja por engano. Nos modelos com lixeira, esconde
// os itens excluídos e recusa apagar de verdade. Operações não previstas são
// recusadas, para nenhuma passar sem filtro.
export function aplicarFiltroDaLoja(modelo, operacao, args = {}, lojaId) {
  if (MODELOS_COM_LIXEIRA.has(modelo) && OPERACOES_DE_EXCLUSAO.has(operacao)) {
    throw new Error(`"${operacao}" apagaria ${modelo} de verdade: use a lixeira (deletedAt).`);
  }
  if (OPERACOES_DE_LEITURA_E_ESCRITA.has(operacao)) {
    return { ...args, where: filtrarWhere(modelo, args.where, lojaId) };
  }
  if (OPERACOES_DE_CRIACAO.has(operacao)) {
    const data = Array.isArray(args.data)
      ? args.data.map((item) => ({ ...item, lojaId }))
      : { ...args.data, lojaId };
    return { ...args, data };
  }
  throw new Error(`A operação "${operacao}" não é suportada pelo filtro de loja.`);
}

// Prisma Client que só enxerga os dados de uma loja (e nada da lixeira).
// É o acesso padrão dos services: assim nenhuma consulta depende de
// alguém lembrar de escrever "lojaId" ou "deletedAt" no where.
export function prismaDaLoja(lojaId) {
  if (!lojaId) throw new Error("prismaDaLoja precisa de um lojaId.");

  const filtroDoModelo = (modelo) => ({
    $allOperations: ({ operation, args, query }) =>
      query(aplicarFiltroDaLoja(modelo, operation, args, lojaId)),
  });
  return prisma.$extends({
    name: "filtroPorLoja",
    query: Object.fromEntries(MODELOS_DA_LOJA.map((modelo) => [modelo, filtroDoModelo(modelo)])),
  });
}

// Acesso sem filtro de loja (nem de lixeira), só para o que é global de fato:
// login, gestão das lojas pelo SUPERADMIN e o resumo consolidado. O nome
// explícito deixa esse acesso visível no código (o ESLint bloqueia importar
// lib/prisma.js direto). Quem usa filtra deletedAt por conta própria.
export const prismaDeTodasAsLojas = prisma;
