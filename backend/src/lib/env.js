import "dotenv/config";
import { z } from "zod";

// Valida as variáveis de ambiente na inicialização: se faltar alguma obrigatória,
// a API nem sobe e diz exatamente o que corrigir (em vez de quebrar no meio do uso).
// Use sempre `env.X` no código, nunca `process.env.X`.
const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3333),
  DATABASE_URL: z.string().startsWith("postgres", "deve ser uma URL do PostgreSQL"),

  JWT_SECRET: z
    .string()
    .min(32, "use pelo menos 32 caracteres aleatórios")
    .refine((v) => !v.startsWith("TROQUE"), "ainda está com o valor de exemplo do .env.example"),
  // Sessão de login (ver lib/sessao.js): dura no máximo SESSAO_DURACAO_HORAS
  // e cai depois de SESSAO_INATIVIDADE_MINUTOS sem uso.
  SESSAO_DURACAO_HORAS: z.coerce.number().int().positive().default(12),
  SESSAO_INATIVIDADE_MINUTOS: z.coerce.number().int().positive().default(120),

  CHAVE_CRIPTOGRAFIA: z
    .string()
    .refine((v) => Buffer.from(v, "base64").length === 32, "deve ter 32 bytes em base64"),

  CORS_ORIGIN: z.string().default("http://localhost:5173"),

  // Opcional: sem ele, info em produção, debug em desenvolvimento e nada nos testes.
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).optional(),

  // Dados da empresa usados no comprovante quando a loja não tem o campo preenchido.
  EMPRESA_NOME: z.string().default("Assistência Técnica"),
  EMPRESA_TELEFONE: z.string().default(""),
  EMPRESA_ENDERECO: z.string().default(""),
  EMPRESA_DOCUMENTO: z.string().default(""),
  EMPRESA_RESPONSAVEL: z.string().default(""),
});

const resultado = schema.safeParse(process.env);

if (!resultado.success) {
  const erros = resultado.error.issues
    .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");
  console.error(`❌  Variáveis de ambiente inválidas:\n${erros}\n   Veja o .env.example.`);
  process.exit(1);
}

export const env = resultado.data;
export const isProd = env.NODE_ENV === "production";
