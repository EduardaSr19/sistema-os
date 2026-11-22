import { z } from "zod";
import { StatusOS } from "@prisma/client";
import { buildComprovante } from "../lib/comprovante.js";
import { capturarErros } from "../lib/capturarErros.js";
import { lerPaginacao } from "../lib/paginacao.js";
import * as ordemService from "../services/ordemService.js";

// Os status válidos vêm do enum StatusOS do schema.prisma (fonte única no backend).
const statusSchema = z.nativeEnum(StatusOS);
const opt = () => z.string().optional().or(z.literal(""));
const dinheiro = () => z.coerce.number().min(0).optional();

const ordemSchema = z.object({
  clienteId: z.string().uuid(),
  informacoesAdicionais: opt(),
  objetoConserto: opt(),
  equipamento: opt(),
  acessorios: opt(),
  marca: z.string().min(1),
  modelo: z.string().min(1),
  serie: opt(),
  imei: opt(),
  senhaAparelho: opt(),
  condicoes: opt(),
  defeitoRelatado: z.string().min(3),
  laudoTecnico: opt(),
  solucao: opt(),
  termoGarantia: opt(),
  garantiaMeses: z.coerce.number().int().min(0).optional(),
  valorMercadorias: dinheiro(),
  valorServicos: dinheiro(),
  descontoValor: dinheiro(),
  descontoPercentual: dinheiro(),
  observacoes: opt(),
  status: statusSchema.optional(),
  tecnicoId: z.string().uuid().optional().nullable(),
  dataPrevisao: z.coerce.date().optional().nullable(),
  // dataEntrega não vem do cliente: é controlada pelo status (ver camposDoStatus no service).
});

const filtrosSchema = z.object({
  status: statusSchema.optional(),
  busca: z.string().trim().optional(),
});

export const listar = capturarErros(async (req, res) => {
  const filtros = filtrosSchema.parse(req.query);
  res.json(
    await ordemService.listar(req.lojaId, { ...filtros, paginacao: lerPaginacao(req.query) }),
  );
});

export const buscarPorId = capturarErros(async (req, res) => {
  res.json(await ordemService.buscarPorId(req.lojaId, req.params.id));
});

export const criar = capturarErros(async (req, res) => {
  const dados = ordemSchema.parse(req.body);
  res.status(201).json(await ordemService.criar(req.lojaId, dados));
});

export const atualizar = capturarErros(async (req, res) => {
  const dados = ordemSchema.partial().parse(req.body);
  res.json(await ordemService.atualizar(req.lojaId, req.params.id, dados));
});

export const alterarStatus = capturarErros(async (req, res) => {
  const { status } = z.object({ status: statusSchema }).parse(req.body);
  res.json(await ordemService.alterarStatus(req.lojaId, req.params.id, status));
});

export const remover = capturarErros(async (req, res) => {
  await ordemService.remover(req.lojaId, req.params.id);
  res.status(204).send();
});

export const comprovante = capturarErros(async (req, res) => {
  const ordem = await ordemService.dadosDoComprovante(req.lojaId, req.params.id);
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `inline; filename="OS-${ordem.numero}.pdf"`);
  const doc = buildComprovante(ordem);
  doc.pipe(res);
  doc.end();
});

export const resumo = capturarErros(async (req, res) => {
  res.json(await ordemService.resumo(req.lojaId));
});
