-- Senha temporária: marca quem precisa criar uma senha nova no próximo acesso.
ALTER TABLE "User" ADD COLUMN "trocarSenha" BOOLEAN NOT NULL DEFAULT false;
