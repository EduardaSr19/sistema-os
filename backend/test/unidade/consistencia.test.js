// Front e back são publicados separadamente (Vercel e Railway), então algumas
// regras existem em cópia nos dois. Este teste falha se as cópias divergirem.
// Precisa da pasta frontend ao lado da backend (como no repositório).
import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";

import { STATUS_LABEL } from "../../src/lib/status.js";
import { calcularTotais as totaisBackend } from "../../src/lib/totais.js";
import { STATUS_CONFIG } from "../../../frontend/src/lib/status.js";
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
