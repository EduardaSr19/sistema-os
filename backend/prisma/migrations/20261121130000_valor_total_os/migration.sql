-- AlterTable
ALTER TABLE "OrdemServico" ADD COLUMN "valorTotal" DECIMAL(10,2) NOT NULL DEFAULT 0;

-- Preenche as OS existentes com a mesma fórmula de lib/totais.js:
-- (mercadorias + serviços) − desconto em R$ − desconto em % sobre o subtotal, nunca negativo.
UPDATE "OrdemServico"
SET "valorTotal" = GREATEST(
  0,
  ("valorMercadorias" + "valorServicos")
    - "descontoValor"
    - ("valorMercadorias" + "valorServicos") * "descontoPercentual" / 100
);
