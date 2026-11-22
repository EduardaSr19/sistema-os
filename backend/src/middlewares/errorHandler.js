import { ZodError } from "zod";
import { ErroApp } from "../lib/erros.js";
import { isProd } from "../lib/env.js";

export function errorHandler(err, req, res, _next) {
  // Regra de negócio lançada pelos services (ex.: 404, 409)
  if (err instanceof ErroApp) {
    return res.status(err.status).json({ error: err.message });
  }

  // Validação Zod
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: "Dados inválidos.",
      detalhes: err.flatten().fieldErrors,
    });
  }

  // Unique constraint Prisma (ex.: e-mail duplicado)
  if (err?.code === "P2002") {
    return res.status(409).json({
      error: `Já existe um registro com este ${err.meta?.target?.join(", ")}.`,
    });
  }

  // Chave estrangeira: registro ainda referenciado por outro (ex.: cliente com OS)
  if (err?.code === "P2003") {
    return res.status(409).json({
      error: "Este registro está vinculado a outros e não pode ser excluído.",
    });
  }

  // Registro não encontrado
  if (err?.code === "P2025") {
    return res.status(404).json({ error: "Registro não encontrado." });
  }

  // CORS bloqueado
  if (err?.message?.startsWith("Origem não permitida")) {
    return res.status(403).json({ error: err.message });
  }

  // Erro inesperado: o pino-http registra a requisição junto com este erro (e o stack).
  res.err = err;
  return res.status(500).json({
    error: "Erro interno do servidor.",
    ...(isProd ? {} : { detalhe: err?.message }),
  });
}
