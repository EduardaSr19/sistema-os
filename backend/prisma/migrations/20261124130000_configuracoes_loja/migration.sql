-- Configurações da loja: prazo de garantia, termo e observações que vêm em cada OS nova.
ALTER TABLE "Loja" ADD COLUMN "garantiaMesesPadrao" INTEGER NOT NULL DEFAULT 3;
ALTER TABLE "Loja" ADD COLUMN "termoGarantiaPadrao" TEXT;
ALTER TABLE "Loja" ADD COLUMN "observacoesPadrao" TEXT;

-- O termo padrão antigo tinha "3 meses" escrito por extenso, e ficava errado quando
-- a OS tinha outro prazo. As OS que guardaram exatamente esse texto passam a usar o
-- marcador {garantia}, trocado pelo prazo da própria OS ao imprimir. Com prazo de
-- 3 meses o comprovante sai igual; com outro prazo, passa a sair o certo.
-- Textos editados à mão não são tocados.
UPDATE "OrdemServico"
SET "termoGarantia" = '{garantia} de garantia contra defeito de fábrica na peça ou serviço realizado. A garantia não cobre aparelhos molhados ou danificados após o serviço.'
WHERE "termoGarantia" = '3 meses de garantia contra defeito de fábrica na peça ou serviço realizado. A garantia não cobre aparelhos molhados ou danificados após o serviço.';
