import pino from "pino";
import { env } from "./env.js";

const NIVEL_PADRAO = { production: "info", development: "debug", test: "silent" };

// Logs em JSON, um por linha: o Railway indexa e permite filtrar por campo.
// No desenvolvimento, o "npm run dev" passa a saída pelo pino-pretty.
export const logger = pino({
  level: env.LOG_LEVEL ?? NIVEL_PADRAO[env.NODE_ENV],
  // Token e senhas nunca vão para o log.
  redact: ["req.headers.authorization", "req.headers.cookie", "senha", "*.senha"],
});
