import { z } from "zod";
import { capturarErros } from "../lib/capturarErros.js";
import * as lojaService from "../services/lojaService.js";

// O logo só pode ser uma imagem embutida (data URL). Um caminho de arquivo faria
// o pdfkit ler arquivos do servidor ao montar o comprovante.
// O frontend gera PNG de até 200x200, que fica bem abaixo deste limite.
const LOGO_MAX_CARACTERES = 500_000;
const logoSchema = z
  .string()
  .max(LOGO_MAX_CARACTERES, "Logo muito grande.")
  .regex(
    /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/,
    "O logo deve ser uma imagem PNG ou JPEG.",
  )
  .or(z.literal("")) // "" = remover o logo
  .nullable()
  .optional();

const lojaSchema = z.object({
  nome: z.string().min(2),
  telefone: z.string().optional(),
  endereco: z.string().optional(),
  documento: z.string().optional(),
  responsavel: z.string().optional(),
  logo: logoSchema,
  ativa: z.boolean().optional(),
});

const usuarioSchema = z.object({
  nome: z.string().min(2),
  email: z.string().email(),
  senha: z.string().min(6),
  role: z.enum(["ADMIN_LOJA", "TECNICO"]).default("ADMIN_LOJA"),
});

export const listar = capturarErros(async (_req, res) => {
  res.json(await lojaService.listar());
});

export const buscarPorId = capturarErros(async (req, res) => {
  res.json(await lojaService.buscarPorId(req.params.id));
});

export const criar = capturarErros(async (req, res) => {
  const dados = lojaSchema.parse(req.body);
  res.status(201).json(await lojaService.criar(dados));
});

export const atualizar = capturarErros(async (req, res) => {
  const dados = lojaSchema.partial().parse(req.body);
  res.json(await lojaService.atualizar(req.params.id, dados));
});

export const criarUsuario = capturarErros(async (req, res) => {
  const dados = usuarioSchema.parse(req.body);
  res.status(201).json(await lojaService.criarUsuario(req.params.id, dados));
});

export const resumoGeral = capturarErros(async (_req, res) => {
  res.json(await lojaService.resumoGeral());
});
