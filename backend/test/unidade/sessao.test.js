import { describe, expect, test } from "vitest";
import { MENSAGENS_DE_FIM, infoDaSessao, motivoDoFim } from "../../src/lib/sessao.js";

// Padrões de env.js: 12 h de duração e 120 min de inatividade.
const agora = new Date("2026-12-02T15:00:00Z");
const minutosAntes = (minutos) => new Date(agora.getTime() - minutos * 60 * 1000);
const sessao = (dados) => ({
  criadaEm: minutosAntes(10),
  ultimoUsoEm: minutosAntes(1),
  encerradaEm: null,
  ...dados,
});

describe("motivoDoFim", () => {
  test("sessão em uso vale", () => {
    expect(motivoDoFim(sessao(), agora)).toBeNull();
    expect(motivoDoFim(sessao({ ultimoUsoEm: minutosAntes(119) }), agora)).toBeNull();
    expect(motivoDoFim(sessao({ criadaEm: minutosAntes(12 * 60 - 1) }), agora)).toBeNull();
  });

  test("encerrada ou inexistente", () => {
    expect(motivoDoFim(null, agora)).toBe(MENSAGENS_DE_FIM.encerrada);
    expect(motivoDoFim(sessao({ encerradaEm: minutosAntes(5) }), agora)).toBe(
      MENSAGENS_DE_FIM.encerrada,
    );
  });

  test("12 h depois do login, mesmo em uso", () => {
    expect(motivoDoFim(sessao({ criadaEm: minutosAntes(12 * 60) }), agora)).toBe(
      MENSAGENS_DE_FIM.expirada,
    );
  });

  test("2 h sem uso", () => {
    expect(motivoDoFim(sessao({ ultimoUsoEm: minutosAntes(120) }), agora)).toBe(
      MENSAGENS_DE_FIM.inativa,
    );
  });
});

test("infoDaSessao informa quanto falta para a duração máxima", () => {
  const criadaEm = new Date("2026-12-02T08:00:00Z");
  expect(infoDaSessao({ criadaEm }, agora)).toEqual({
    segundosParaExpirar: 5 * 60 * 60, // 15h → 20h
    inatividadeMinutos: 120,
  });
  expect(infoDaSessao({ criadaEm: minutosAntes(13 * 60) }, agora).segundosParaExpirar).toBe(0);
});
