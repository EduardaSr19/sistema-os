import { describe, expect, test } from "vitest";
import { aplicarFiltroDaLoja, prismaDaLoja } from "../../src/lib/prismaLoja.js";

const LOJA = "loja-a";

describe("aplicarFiltroDaLoja", () => {
  test("acrescenta o lojaId ao where, mantendo os outros filtros", () => {
    const args = aplicarFiltroDaLoja("findMany", { where: { status: "ABERTA" }, take: 5 }, LOJA);
    expect(args).toEqual({ where: { status: "ABERTA", lojaId: LOJA }, take: 5 });
  });

  test("sobrescreve um lojaId de outra loja vindo de quem chamou", () => {
    const args = aplicarFiltroDaLoja("findFirst", { where: { id: "1", lojaId: "loja-b" } }, LOJA);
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
    expect(aplicarFiltroDaLoja(operacao, { where: { id: "1" } }, LOJA).where).toEqual({
      id: "1",
      lojaId: LOJA,
    });
  });

  test("funciona sem argumentos (ex.: count())", () => {
    expect(aplicarFiltroDaLoja("count", undefined, LOJA)).toEqual({ where: { lojaId: LOJA } });
  });

  test("grava o lojaId na criação", () => {
    const args = aplicarFiltroDaLoja("create", { data: { nome: "Ana", lojaId: "loja-b" } }, LOJA);
    expect(args.data).toEqual({ nome: "Ana", lojaId: LOJA });
  });

  test("grava o lojaId em cada item do createMany", () => {
    const args = aplicarFiltroDaLoja(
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
    expect(() => aplicarFiltroDaLoja("upsert", {}, LOJA)).toThrow(/não é suportada/);
  });
});

describe("prismaDaLoja", () => {
  test("exige um lojaId", () => {
    expect(() => prismaDaLoja(null)).toThrow(/precisa de um lojaId/);
  });
});
