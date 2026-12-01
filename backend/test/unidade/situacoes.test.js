import { describe, expect, test } from "vitest";
import { filtroDaSituacao, mesEmSaoPaulo, ultimosMeses } from "../../src/lib/situacoes.js";

describe("filtroDaSituacao", () => {
  test("atrasadas: a OS só atrasa depois que o dia previsto acaba (fuso de São Paulo)", () => {
    // 22h do dia 24 em São Paulo (já é dia 25 em UTC): previsão para o dia 24 ainda vale.
    const agora = new Date("2026-11-25T01:00:00Z");
    expect(filtroDaSituacao("atrasadas", agora).dataPrevisao).toEqual({
      lt: new Date("2026-11-24T00:00:00Z"),
    });
  });

  test("paradas: entrada há mais de 90 dias, ainda não entregue", () => {
    const agora = new Date("2026-11-24T12:00:00Z");
    expect(filtroDaSituacao("paradas", agora)).toEqual({
      status: { notIn: ["ENTREGUE", "CANCELADA"] },
      dataEntrada: { lt: new Date("2026-08-26T12:00:00Z") },
    });
  });

  test("situação desconhecida é erro de programação", () => {
    expect(() => filtroDaSituacao("qualquer")).toThrow(/desconhecida/);
  });
});

describe("meses", () => {
  test("o mês segue o calendário de São Paulo", () => {
    // 23h do dia 30/11 em São Paulo.
    expect(mesEmSaoPaulo(new Date("2026-12-01T02:00:00Z"))).toBe("2026-11");
  });

  test("últimos meses atravessam a virada do ano, do mais antigo ao atual", () => {
    expect(ultimosMeses(3, new Date("2026-01-15T12:00:00Z"))).toEqual([
      "2025-11",
      "2025-12",
      "2026-01",
    ]);
  });
});
