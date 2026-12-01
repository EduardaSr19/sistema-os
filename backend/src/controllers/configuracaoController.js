import { z } from "zod";
import { capturarErros } from "../lib/capturarErros.js";
import * as configuracaoService from "../services/configuracaoService.js";

// Texto vazio é válido: a loja pode não querer termo ou observações.
const textoLongo = z.string().trim().max(5000, "Texto longo demais (máximo de 5.000 caracteres).");

const configuracoesSchema = z.object({
  garantiaMeses: z.coerce.number().int().min(0).max(120),
  termoGarantia: textoLongo,
  observacoes: textoLongo,
});

export const buscar = capturarErros(async (req, res) => {
  res.json(await configuracaoService.buscar(req.lojaId));
});

export const atualizar = capturarErros(async (req, res) => {
  const dados = configuracoesSchema.parse(req.body);
  res.json(await configuracaoService.atualizar(req.lojaId, dados));
});
