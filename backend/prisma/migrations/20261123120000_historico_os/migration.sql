-- Histórico de status das OS (auditoria).
-- As OS que já existem não ganham registros retroativos: o histórico anterior
-- não é conhecido, e inventar um passaria uma informação falsa.

-- CreateTable
CREATE TABLE "HistoricoOS" (
    "id" TEXT NOT NULL,
    "lojaId" TEXT NOT NULL,
    "ordemId" TEXT NOT NULL,
    "statusAnterior" "StatusOS",
    "statusNovo" "StatusOS" NOT NULL,
    "usuarioId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HistoricoOS_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HistoricoOS_ordemId_createdAt_idx" ON "HistoricoOS"("ordemId", "createdAt");

-- CreateIndex
CREATE INDEX "HistoricoOS_lojaId_idx" ON "HistoricoOS"("lojaId");

-- AddForeignKey
ALTER TABLE "HistoricoOS" ADD CONSTRAINT "HistoricoOS_lojaId_fkey" FOREIGN KEY ("lojaId") REFERENCES "Loja"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HistoricoOS" ADD CONSTRAINT "HistoricoOS_ordemId_fkey" FOREIGN KEY ("ordemId") REFERENCES "OrdemServico"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HistoricoOS" ADD CONSTRAINT "HistoricoOS_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
