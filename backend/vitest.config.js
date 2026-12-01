import "dotenv/config"; // permite definir DATABASE_URL_TESTE no .env
import { defineConfig } from "vitest/config";

// Os testes nunca usam o DATABASE_URL do .env (o banco de desenvolvimento):
// o valor abaixo sobrescreve. Os de integração só rodam quando DATABASE_URL_TESTE
// aponta para um banco próprio para testes; sem ele, são pulados.
export default defineConfig({
  test: {
    env: {
      NODE_ENV: "test",
      DATABASE_URL: process.env.DATABASE_URL_TESTE ?? "postgresql://sem-banco@localhost:5432/teste",
      JWT_SECRET: "segredo-usado-somente-nos-testes-automatizados",
      CHAVE_CRIPTOGRAFIA: Buffer.alloc(32, 7).toString("base64"),
      CORS_ORIGIN: "http://localhost:5173",
    },
    globalSetup: "test/setup/migrarBancoDeTeste.js",
    // Os testes de senha fazem vários hashes bcrypt (lentos de propósito, custo 12)
    // e conversam com o banco: o limite padrão de 5 s fica apertado em máquinas lentas.
    testTimeout: 20_000,
  },
});
