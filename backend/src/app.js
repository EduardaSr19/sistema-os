import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { pinoHttp } from "pino-http";
import authRoutes from "./routes/authRoutes.js";
import lojaRoutes from "./routes/lojaRoutes.js";
import clienteRoutes from "./routes/clienteRoutes.js";
import ordemRoutes from "./routes/ordemRoutes.js";
import usuarioRoutes from "./routes/usuarioRoutes.js";
import configuracaoRoutes from "./routes/configuracaoRoutes.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { env } from "./lib/env.js";
import { logger } from "./lib/logger.js";

// Status de resposta → nível do log, para filtrar só o que deu problema.
function nivelDoLog(_req, res, err) {
  if (err || res.statusCode >= 500) return "error";
  if (res.statusCode >= 400) return "warn";
  return "info";
}

const app = express();
app.use(
  pinoHttp({
    logger,
    customLogLevel: nivelDoLog,
    // O health check ("/") é chamado o tempo todo pelo Railway e só faria ruído.
    autoLogging: { ignore: (req) => req.url === "/" },
    // Só o essencial de cada requisição; os headers deixariam cada linha enorme.
    serializers: {
      req: (req) => ({ id: req.id, method: req.method, url: req.url }),
      res: (res) => ({ statusCode: res.statusCode }),
    },
  }),
);
app.use(helmet());
app.set("trust proxy", 1);
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || origin === env.CORS_ORIGIN) return cb(null, true);
      cb(new Error(`Origem não permitida pelo CORS: ${origin}`));
    },
    credentials: true,
  }),
);
// Limite geral por endereço; o login tem um limite próprio (routes/authRoutes.js).
app.use(rateLimit({ windowMs: 60_000, max: 300, standardHeaders: true, legacyHeaders: false }));

app.use(express.json({ limit: "2mb" }));
app.get("/", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/lojas", lojaRoutes);
app.use("/api/clientes", clienteRoutes);
app.use("/api/ordens", ordemRoutes);
app.use("/api/usuarios", usuarioRoutes);
app.use("/api/configuracoes", configuracaoRoutes);
app.use(errorHandler);
export default app;
