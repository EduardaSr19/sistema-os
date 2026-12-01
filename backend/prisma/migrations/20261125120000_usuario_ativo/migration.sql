-- Usuários podem ser desativados (em vez de excluídos, para não perder o histórico das OS).
ALTER TABLE "User" ADD COLUMN "ativo" BOOLEAN NOT NULL DEFAULT true;
