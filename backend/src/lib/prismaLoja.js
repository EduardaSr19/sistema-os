import { prisma } from "./prisma.js";

// Modelos que pertencem a uma loja (têm a coluna lojaId).
const MODELOS_DA_LOJA = ["cliente", "ordemServico", "user"];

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

// Prende a operação à loja: o lojaId entra no where (leitura, edição e exclusão)
// ou no data (criação). Sobrescreve qualquer lojaId vindo de quem chamou, então
// não há como consultar outra loja por engano. Operações não previstas são
// recusadas, para nenhuma passar sem filtro.
export function aplicarFiltroDaLoja(operacao, args = {}, lojaId) {
  if (OPERACOES_DE_LEITURA_E_ESCRITA.has(operacao)) {
    return { ...args, where: { ...args.where, lojaId } };
  }
  if (OPERACOES_DE_CRIACAO.has(operacao)) {
    const data = Array.isArray(args.data)
      ? args.data.map((item) => ({ ...item, lojaId }))
      : { ...args.data, lojaId };
    return { ...args, data };
  }
  throw new Error(`A operação "${operacao}" não é suportada pelo filtro de loja.`);
}

// Prisma Client que só enxerga os dados de uma loja.
// É o acesso padrão dos services: assim nenhuma consulta depende de
// alguém lembrar de escrever "lojaId" no where.
export function prismaDaLoja(lojaId) {
  if (!lojaId) throw new Error("prismaDaLoja precisa de um lojaId.");

  const filtro = {
    $allOperations: ({ operation, args, query }) =>
      query(aplicarFiltroDaLoja(operation, args, lojaId)),
  };
  return prisma.$extends({
    name: "filtroPorLoja",
    query: Object.fromEntries(MODELOS_DA_LOJA.map((modelo) => [modelo, filtro])),
  });
}

// Acesso sem filtro de loja, só para o que é global de fato: login, gestão das
// lojas pelo SUPERADMIN e o resumo consolidado. O nome explícito deixa esse
// acesso visível no código (o ESLint bloqueia importar lib/prisma.js direto).
export const prismaDeTodasAsLojas = prisma;
