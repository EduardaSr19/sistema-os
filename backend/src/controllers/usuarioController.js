import { z } from "zod";
import { capturarErros } from "../lib/capturarErros.js";
import * as usuarioService from "../services/usuarioService.js";

// Perfis que a equipe de uma loja pode ter (SUPERADMIN não se cria por aqui).
const perfilSchema = z.enum(["ADMIN_LOJA", "TECNICO"]);

const novoUsuarioSchema = z.object({
  nome: z.string().trim().min(2),
  email: z.string().trim().toLowerCase().email(),
  role: perfilSchema.default("TECNICO"),
});

// Edição parcial: só o que vier no corpo muda.
const edicaoSchema = z
  .object({
    nome: z.string().trim().min(2),
    email: z.string().trim().toLowerCase().email(),
    role: perfilSchema,
    ativo: z.boolean(),
  })
  .partial();

export const listar = capturarErros(async (req, res) => {
  res.json(await usuarioService.listar(req.lojaId));
});

export const criar = capturarErros(async (req, res) => {
  const dados = novoUsuarioSchema.parse(req.body);
  res.status(201).json(await usuarioService.criar(req.lojaId, dados, req.user.id));
});

export const atualizar = capturarErros(async (req, res) => {
  const dados = edicaoSchema.parse(req.body);
  res.json(await usuarioService.atualizar(req.lojaId, req.params.id, dados, req.user.id));
});

export const redefinirSenha = capturarErros(async (req, res) => {
  res.json(
    await usuarioService.redefinirSenha(req.lojaId, {
      usuarioId: req.params.id,
      autorId: req.user.id,
    }),
  );
});
