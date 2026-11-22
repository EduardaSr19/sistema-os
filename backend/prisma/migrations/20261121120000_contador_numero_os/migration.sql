-- AlterTable
ALTER TABLE "Loja" ADD COLUMN "ultimoNumeroOS" INTEGER NOT NULL DEFAULT 0;

-- Preenche o contador com o maior número já usado em cada loja,
-- para a numeração continuar de onde parou.
UPDATE "Loja" l
SET "ultimoNumeroOS" = COALESCE(
  (SELECT MAX(o."numero") FROM "OrdemServico" o WHERE o."lojaId" = l."id"),
  0
);
