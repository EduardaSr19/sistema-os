import { describe, expect, test } from "vitest";
import { aplicarFiltroDaLoja, prismaDaLoja } from "../../src/lib/prismaLoja.js";

const LOJA = "loja-a";

// "user" não tem lixeira: isola os testes do filtro de loja.
// "ordemServico" e "cliente" têm: são usados nos testes da lixeira.
describe("aplicarFiltroDaLoja: loja", () => {
  test("acrescenta o lojaId ao where, mantendo os outros filtros", () => {
    const args = aplicarFiltroDaLoja(
      "user",
      "findMany",
      { where: { role: "TECNICO" }, take: 5 },
      LOJA,
    );
    expect(args).toEqual({ where: { role: "TECNICO", lojaId: LOJA }, take: 5 });
  });

  test("sobrescreve um lojaId de outra loja vindo de quem chamou", () => {
    const args = aplicarFiltroDaLoja(
      "user",
      "findFirst",
      { where: { id: "1", lojaId: "loja-b" } },
      LOJA,
    );
    expect(args.where.lojaId).toBe(LOJA);
  });

  test.each([
    "findUnique",
    "count",
    "groupBy",
    "aggregate",
    "update",
    "updateMany",
    "delete",
    "deleteMany",
  ])("filtra a operação %s", (operacao) => {
    expect(aplicarFiltroDaLoja("user", operacao, { where: { id: "1" } }, LOJA).where).toEqual({
      id: "1",
      lojaId: LOJA,
    });
  });

  test("funciona sem argumentos (ex.: count())", () => {
    expect(aplicarFiltroDaLoja("user", "count", undefined, LOJA)).toEqual({
      where: { lojaId: LOJA },
    });
  });

  test("grava o lojaId na criação", () => {
    const args = aplicarFiltroDaLoja(
      "cliente",
      "create",
      { data: { nome: "Ana", lojaId: "loja-b" } },
      LOJA,
    );
    expect(args.data).toEqual({ nome: "Ana", lojaId: LOJA });
  });

  test("grava o lojaId em cada item do createMany", () => {
    const args = aplicarFiltroDaLoja(
      "cliente",
      "createMany",
      { data: [{ nome: "Ana" }, { nome: "Bia" }] },
      LOJA,
    );
    expect(args.data).toEqual([
      { nome: "Ana", lojaId: LOJA },
      { nome: "Bia", lojaId: LOJA },
    ]);
  });

  test("recusa operações não previstas, em vez de deixá-las sem filtro", () => {
    expect(() => aplicarFiltroDaLoja("user", "upsert", {}, LOJA)).toThrow(/não é suportada/);
  });
});

describe("aplicarFiltroDaLoja: lixeira", () => {
  test.each(["findMany", "findFirst", "count", "groupBy", "update", "updateMany"])(
    "%s esconde os itens da lixeira por padrão",
    (operacao) => {
      const args = aplicarFiltroDaLoja("ordemServico", operacao, { where: { id: "1" } }, LOJA);
      expect(args.where).toEqual({ id: "1", lojaId: LOJA, deletedAt: null });
    },
  );

  test("respeita quem pede a lixeira explicitamente", () => {
    const naLixeira = { deletedAt: { not: null } };
    const args = aplicarFiltroDaLoja("cliente", "findMany", { where: naLixeira }, LOJA);
    expect(args.where).toEqual({ deletedAt: { not: null }, lojaId: LOJA });
  });

  test.each(["delete", "deleteMany"])("recusa %s, que apagaria de verdade", (operacao) => {
    expect(() =>
      aplicarFiltroDaLoja("ordemServico", operacao, { where: { id: "1" } }, LOJA),
    ).toThrow(/use a lixeira/);
  });

  test("modelos sem lixeira não ganham o filtro de deletedAt", () => {
    const args = aplicarFiltroDaLoja("historicoOS", "findMany", { where: { ordemId: "1" } }, LOJA);
    expect(args.where).toEqual({ ordemId: "1", lojaId: LOJA });
  });
});

describe("prismaDaLoja", () => {
  test("exige um lojaId", () => {
    expect(() => prismaDaLoja(null)).toThrow(/precisa de um lojaId/);
  });
});
