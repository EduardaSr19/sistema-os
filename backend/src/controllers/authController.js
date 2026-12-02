import { z } from "zod";
import { capturarErros } from "../lib/capturarErros.js";
import { senhaSchema } from "../lib/senha.js";
import * as authService from "../services/authService.js";

const loginSchema = z.object({
  email: z.string().email(),
  senha: z.string().min(1),
});

const trocaDeSenhaSchema = z.object({
  senhaAtual: z.string().min(1),
  novaSenha: senhaSchema,
});

export const login = capturarErros(async (req, res) => {
  const { email, senha } = loginSchema.parse(req.body);
  res.json(await authService.autenticar(email, senha));
});

export const me = capturarErros(async (req, res) => {
  res.json(await authService.sessaoAtual(req.user.id, req.sessao));
});

export const sair = capturarErros(async (req, res) => {
  await authService.sair(req.sessao.id);
  res.status(204).send();
});

export const trocarSenha = capturarErros(async (req, res) => {
  const dados = trocaDeSenhaSchema.parse(req.body);
  res.json(await authService.trocarSenha(req.user.id, dados, req.sessao.id));
});
