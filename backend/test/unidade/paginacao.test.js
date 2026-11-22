import { describe, expect, test } from "vitest";
import { lerPaginacao, respostaPaginada } from "../../src/lib/paginacao.js";

describe("lerPaginacao", () => {
  test("usa página 1 com 20 itens quando nada é informado", () => {
    expect(lerPaginacao({})).toEqual({ pagina: 1, porPagina: 20, skip: 0, take: 20 });
  });

  test("calcula o skip a partir da página", () => {
    expect(lerPaginacao({ pagina: "3", porPagina: "10" })).toMatchObject({ skip: 20, take: 10 });
  });

  test.each([
    [{ pagina: "0" }, 1],
    [{ pagina: "abc" }, 1],
    [{ pagina: "2.5" }, 1],
  ])("página inválida %j cai na primeira", (query, pagina) => {
    expect(lerPaginacao(query).pagina).toBe(pagina);
  });

  test("não aceita mais de 100 por página", () => {
    expect(lerPaginacao({ porPagina: "500" }).porPagina).toBe(20);
    expect(lerPaginacao({ porPagina: "100" }).porPagina).toBe(100);
  });
});

describe("respostaPaginada", () => {
  test("calcula o total de páginas", () => {
    expect(respostaPaginada([], 41, { pagina: 3, porPagina: 20 }).totalPaginas).toBe(3);
  });

  test("lista vazia ainda tem uma página", () => {
    expect(respostaPaginada([], 0, { pagina: 1, porPagina: 20 }).totalPaginas).toBe(1);
  });
});
