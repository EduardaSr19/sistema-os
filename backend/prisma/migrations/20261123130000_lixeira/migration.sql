-- Lixeira para OS e clientes: "excluir" passa a preencher deletedAt
-- (e quem excluiu), em vez de apagar a linha.

-- AlterTable
ALTER TABLE "Cliente" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "excluidoPorId" TEXT;

-- AlterTable
ALTER TABLE "OrdemServico" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "excluidoPorId" TEXT;

-- AddForeignKey
ALTER TABLE "Cliente" ADD CONSTRAINT "Cliente_excluidoPorId_fkey" FOREIGN KEY ("excluidoPorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdemServico" ADD CONSTRAINT "OrdemServico_excluidoPorId_fkey" FOREIGN KEY ("excluidoPorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
