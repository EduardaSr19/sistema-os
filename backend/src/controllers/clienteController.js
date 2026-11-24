import { z } from "zod";
import { capturarErros } from "../lib/capturarErros.js";
import { lerPaginacao } from "../lib/paginacao.js";
import * as clienteService from "../services/clienteService.js";

const clienteSchema = z.object({
  nome: z.string().min(2),
  telefone: z.string().min(8),
  email: z.string().email().optional().or(z.literal("")),
  cpfCnpj: z.string().optional(),
  endereco: z.string().optional(),
  bairro: z.string().optional(),
  cep: z.string().optional(),
});

const filtrosSchema = z.object({ busca: z.string().trim().optional() });

export const listar = capturarErros(async (req, res) => {
  const { busca } = filtrosSchema.parse(req.query);
  res.json(await clienteService.listar(req.lojaId, { busca, paginacao: lerPaginacao(req.query) }));
});

export const buscarPorId = capturarErros(async (req, res) => {
  res.json(await clienteService.buscarPorId(req.lojaId, req.params.id));
});

export const criar = capturarErros(async (req, res) => {
  const dados = clienteSchema.parse(req.body);
  res.status(201).json(await clienteService.criar(req.lojaId, dados));
});

export const atualizar = capturarErros(async (req, res) => {
  const dados = clienteSchema.partial().parse(req.body);
  res.json(await clienteService.atualizar(req.lojaId, req.params.id, dados));
});

export const moverParaLixeira = capturarErros(async (req, res) => {
  await clienteService.moverParaLixeira(req.lojaId, req.params.id, req.user.id);
  res.status(204).send();
});

export const listarLixeira = capturarErros(async (req, res) => {
  res.json(await clienteService.listarLixeira(req.lojaId, { paginacao: lerPaginacao(req.query) }));
});

export const restaurar = capturarErros(async (req, res) => {
  res.json(await clienteService.restaurar(req.lojaId, req.params.id));
});
