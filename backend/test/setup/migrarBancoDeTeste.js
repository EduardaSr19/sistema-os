import { execSync } from "node:child_process";

// Antes dos testes de integração, aplica as migrations no banco de teste.
// Sem DATABASE_URL_TESTE não há banco: os testes de integração são pulados.
export default function setup() {
  const url = process.env.DATABASE_URL_TESTE;
  if (!url) return;
  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: url },
    stdio: "inherit",
  });
}
