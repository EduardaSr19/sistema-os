// env.js vem primeiro: carrega o .env e valida antes de qualquer outro módulo.
import { env } from "./lib/env.js";
import app from "./app.js";
import { logger } from "./lib/logger.js";
import { prisma } from "./lib/prisma.js";

const server = app.listen(env.PORT, () => {
  logger.info(`API rodando na porta ${env.PORT} [${env.NODE_ENV}]`);
});

// Graceful shutdown: fecha conexões antes de sair
function shutdown(signal) {
  logger.info(`${signal} recebido. Encerrando...`);
  server.close(async () => {
    await prisma.$disconnect();
    logger.info("Conexões fechadas.");
    process.exit(0);
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
