// Front e back são publicados separadamente (Vercel e Railway), então algumas
// regras existem em cópia nos dois. Este teste falha se as cópias divergirem.
// Precisa da pasta frontend ao lado da backend (como no repositório).
import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";

import { STATUS_LABEL } from "../../src/lib/status.js";
import { calcularTotais as totaisBackend } from "../../src/lib/totais.js";
import {
  STATUS_CONFIG,
  STATUS_EM_ANDAMENTO as STATUS_EM_ANDAMENTO_FRONTEND,
  SITUACAO_CONFIG,
} from "../../../frontend/src/lib/status.js";
import { SITUACOES, STATUS_EM_ANDAMENTO } from "../../src/lib/situacoes.js";
import { aplicarPrazo as prazoBackend } from "../../src/lib/termoGarantia.js";
import { aplicarPrazo as prazoFrontend } from "../../../frontend/src/lib/termoGarantia.js";
import { calcularTotais as totaisFrontend } from "../../../frontend/src/lib/totais.js";

// Lê os valores do enum StatusOS direto do schema.prisma (sem depender do Prisma Client).
function statusDoSchemaPrisma() {
  const schema = readFileSync(new URL("../../prisma/schema.prisma", import.meta.url), "utf8");
  const corpoDoEnum = schema.match(/enum StatusOS \{([^}]*)\}/)[1];
  return corpoDoEnum.split(/\s+/).filter(Boolean);
}

describe("status", () => {
  test("mesmos valores, na mesma ordem, no Prisma, no backend e no frontend", () => {
    const statusPrisma = statusDoSchemaPrisma();
    expect(Object.keys(STATUS_LABEL), "backend/src/lib/status.js").toEqual(statusPrisma);
    expect(Object.keys(STATUS_CONFIG), "frontend/src/lib/status.js").toEqual(statusPrisma);
  });

  test("mesmos rótulos no backend (PDF) e no frontend (telas)", () => {
    const rotulosFrontend = Object.fromEntries(
      Object.entries(STATUS_CONFIG).map(([status, config]) => [status, config.label]),
    );
    expect(rotulosFrontend).toEqual(STATUS_LABEL);
  });
});

describe("totais", () => {
  test.each([
    {},
    { valorMercadorias: 100, valorServicos: 50 },
    { valorMercadorias: 100, valorServicos: 50, descontoValor: 10, descontoPercentual: 10 },
    { valorServicos: 10, descontoValor: 50 }, // desconto maior que o subtotal
    { valorMercadorias: "99.90", descontoPercentual: "15" }, // texto, como vem do input e do Prisma
    { valorMercadorias: "", valorServicos: null }, // campos vazios
  ])("frontend e backend calculam o mesmo valor para %j", (caso) => {
    expect(totaisFrontend(caso)).toEqual(totaisBackend(caso));
  });
});

describe("situações", () => {
  test("mesmos status em andamento no backend e no frontend", () => {
    expect(STATUS_EM_ANDAMENTO_FRONTEND).toEqual(STATUS_EM_ANDAMENTO);
  });

  test("o frontend tem rótulo para cada situação que a API aceita", () => {
    expect(Object.keys(SITUACAO_CONFIG)).toEqual(SITUACOES);
  });
});

describe("termo de garantia", () => {
  test.each([
    ["{garantia} de garantia.", 3],
    ["{garantia} de garantia.", 1],
    ["Prazo: {garantia}. Repito: {garantia}.", 6],
    ["Sem marcador.", 12],
  ])("frontend e backend montam o mesmo texto para %j com %i meses", (termo, meses) => {
    expect(prazoFrontend(termo, meses)).toBe(prazoBackend(termo, meses));
  });

  test("o prazo concorda em número", () => {
    expect(prazoBackend("{garantia} de garantia", 1)).toBe("1 mês de garantia");
    expect(prazoBackend("{garantia} de garantia", 6)).toBe("6 meses de garantia");
  });
});
