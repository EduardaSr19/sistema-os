import { z } from "zod";
import { capturarErros } from "../lib/capturarErros.js";
import * as authService from "../services/authService.js";

const loginSchema = z.object({
  email: z.string().email(),
  senha: z.string().min(1),
});

export const login = capturarErros(async (req, res) => {
  const { email, senha } = loginSchema.parse(req.body);
  res.json(await authService.autenticar(email, senha));
});

export const me = capturarErros(async (req, res) => {
  res.json(await authService.buscarUsuario(req.user.id));
});
