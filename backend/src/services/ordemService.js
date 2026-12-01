import { prismaDaLoja, prismaDeTodasAsLojas } from "../lib/prismaLoja.js";
import { ErroApp } from "../lib/erros.js";
import { cifrar, decifrar } from "../lib/cripto.js";
import { calcularTotais } from "../lib/totais.js";
import { respostaPaginada } from "../lib/paginacao.js";
import { SITUACOES, filtroDaSituacao, mesEmSaoPaulo, ultimosMeses } from "../lib/situacoes.js";
import * as configuracaoService from "./configuracaoService.js";

const include = {
  cliente: { select: { id: true, nome: true, telefone: true } },
  tecnico: { select: { id: true, nome: true } },
};

async function buscarOrdem(db, id, incluir) {
  const ordem = await db.ordemServico.findFirst({ where: { id }, include: incluir });
  if (!ordem) throw new ErroApp(404, "Ordem não encontrada.");
  return ordem;
}

// Reserva o próximo número de OS da loja (deve rodar dentro de uma transação).
// O increment é atômico e trava a linha da loja até o fim da transação, então
// criações simultâneas recebem números diferentes. Se a criação falhar, o
// rollback devolve o número e a sequência não pula.
async function proximoNumero(tx, lojaId) {
  const { ultimoNumeroOS } = await tx.loja.update({
    where: { id: lojaId },
    data: { ultimoNumeroOS: { increment: 1 } },
    select: { ultimoNumeroOS: true },
  });
  return ultimoNumeroOS;
}

// Garante que o cliente e o técnico informados são da mesma loja da OS
// (o db já filtra pela loja: um ID de outra loja simplesmente não é encontrado).
// Sem isso, a OS apontaria para dados de outra loja (ex.: no comprovante).
async function validarVinculos(db, { clienteId, tecnicoId }) {
  if (
    clienteId &&
    !(await db.cliente.findFirst({ where: { id: clienteId }, select: { id: true } }))
  ) {
    throw new ErroApp(400, "Cliente não encontrado nesta loja.");
  }
  if (tecnicoId && !(await db.user.findFirst({ where: { id: tecnicoId }, select: { id: true } }))) {
    throw new ErroApp(400, "Técnico não encontrado nesta loja.");
  }
}

// Campos que mudam junto com o status, para criar, editar e alterar status seguirem a mesma regra:
// ao entrar em ENTREGUE registra a data e apaga a senha do aparelho (LGPD);
// ao sair de ENTREGUE, a data de entrega deixa de valer.
function camposDoStatus(statusAnterior, statusNovo) {
  if (statusNovo === statusAnterior) return {};
  if (statusNovo === "ENTREGUE") return { dataEntrega: new Date(), senhaAparelho: null };
  if (statusAnterior === "ENTREGUE") return { dataEntrega: null };
  return {};
}

// ----- Senha do aparelho (LGPD) -----
// Fica cifrada no banco, só aparece no detalhe da OS (nunca na lista nem no PDF)
// e é apagada quando o aparelho é entregue ao cliente.

// Valor a gravar: a senha cifrada, ou null se estiver vazia ou a OS for entregue.
function senhaParaGravar(senha, status) {
  if (!senha || status === "ENTREGUE") return null;
  return cifrar(senha);
}

function semSenhaAparelho({ senhaAparelho, ...ordem }) {
  return ordem;
}

function comSenhaAparelho(ordem) {
  return { ...ordem, senhaAparelho: decifrar(ordem.senhaAparelho) };
}

// ----- Histórico de status (auditoria) -----

function registrarHistorico(tx, { ordemId, statusAnterior, statusNovo, autorId }) {
  return tx.historicoOS.create({
    data: { ordemId, statusAnterior, statusNovo, usuarioId: autorId },
  });
}

// Grava as alterações da OS e, se o status mudou, o histórico, na mesma transação:
// ou os dois ficam gravados, ou nenhum.
// O where com o status lido antes garante que ninguém trocou o status nesse meio
// tempo. Sem isso, duas trocas simultâneas gerariam um histórico com a origem errada.
async function gravarAlteracoes(db, existe, alteracoes, autorId) {
  return db.$transaction(async (tx) => {
    const { count } = await tx.ordemServico.updateMany({
      where: { id: existe.id, status: existe.status },
      data: alteracoes,
    });
    if (count === 0) {
      throw new ErroApp(
        409,
        "Esta OS acabou de ser alterada por outra pessoa. Recarregue a página e tente de novo.",
      );
    }

    const statusNovo = alteracoes.status ?? existe.status;
    if (statusNovo !== existe.status) {
      await registrarHistorico(tx, {
        ordemId: existe.id,
        statusAnterior: existe.status,
        statusNovo,
        autorId,
      });
    }
    return tx.ordemServico.findFirst({ where: { id: existe.id }, include });
  });
}

export async function listar(lojaId, { status, situacao, busca, paginacao }) {
  const db = prismaDaLoja(lojaId);
  const where = {
    ...(status && { status }),
    // Dentro de AND para não sobrescrever o `status` acima (os dois podem vir juntos).
    ...(situacao && { AND: [filtroDaSituacao(situacao)] }),
    ...(busca && { cliente: { nome: { contains: busca, mode: "insensitive" } } }),
  };

  const [ordens, total] = await db.$transaction([
    db.ordemServico.findMany({
      where,
      include,
      // O id desempata OS criadas no mesmo instante, para nenhuma repetir ou sumir entre páginas.
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: paginacao.skip,
      take: paginacao.take,
    }),
    db.ordemServico.count({ where }),
  ]);
  return respostaPaginada(ordens.map(semSenhaAparelho), total, paginacao);
}

export async function buscarPorId(lojaId, id) {
  const ordem = await buscarOrdem(prismaDaLoja(lojaId), id, include);
  return comSenhaAparelho(ordem);
}

// autorId: usuário que fez a operação, registrado no histórico de status.
export async function criar(lojaId, dados, autorId) {
  const db = prismaDaLoja(lojaId);
  await validarVinculos(db, dados);
  // Campos não enviados recebem os padrões da loja (Configurações).
  const padroes = await configuracaoService.buscar(lojaId);

  const ordem = await db.$transaction(async (tx) => {
    const numero = await proximoNumero(tx, lojaId);
    const criada = await tx.ordemServico.create({
      data: {
        ...padroes,
        ...dados,
        senhaAparelho: senhaParaGravar(dados.senhaAparelho, dados.status),
        valorTotal: calcularTotais(dados).total,
        ...camposDoStatus(null, dados.status),
        numero,
      },
      include,
    });
    // Primeiro registro: quem abriu a OS e com qual status.
    await registrarHistorico(tx, {
      ordemId: criada.id,
      statusAnterior: null,
      statusNovo: criada.status,
      autorId,
    });
    return criada;
  });
  return comSenhaAparelho(ordem);
}

export async function atualizar(lojaId, id, dados, autorId) {
  const db = prismaDaLoja(lojaId);
  const existe = await buscarOrdem(db, id);
  await validarVinculos(db, dados);

  const statusFinal = dados.status ?? existe.status;
  const alteracoes = {
    ...dados,
    // A edição pode trazer só parte dos valores: o total usa o que já estava gravado no resto.
    valorTotal: calcularTotais({ ...existe, ...dados }).total,
    ...camposDoStatus(existe.status, statusFinal),
  };
  // A senha só é regravada se veio no corpo ou se a OS está (ou ficou) entregue.
  if (dados.senhaAparelho !== undefined || statusFinal === "ENTREGUE") {
    alteracoes.senhaAparelho = senhaParaGravar(dados.senhaAparelho, statusFinal);
  }

  const ordem = await gravarAlteracoes(db, existe, alteracoes, autorId);
  return comSenhaAparelho(ordem);
}

export async function alterarStatus(lojaId, id, status, autorId) {
  const db = prismaDaLoja(lojaId);
  const existe = await buscarOrdem(db, id);
  const alteracoes = { status, ...camposDoStatus(existe.status, status) };
  const ordem = await gravarAlteracoes(db, existe, alteracoes, autorId);
  return comSenhaAparelho(ordem);
}

// Mudanças de status da OS, da mais antiga para a mais recente.
export async function historico(lojaId, id) {
  const db = prismaDaLoja(lojaId);
  await buscarOrdem(db, id);
  return db.historicoOS.findMany({
    where: { ordemId: id },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      statusAnterior: true,
      statusNovo: true,
      createdAt: true,
      usuario: { select: { nome: true } },
    },
  });
}

// ----- Lixeira -----
// A OS "excluída" continua no banco (com o histórico) e pode ser restaurada.
// Pedir deletedAt explicitamente no where é o que faz o filtro de loja
// enxergar a lixeira (ver lib/prismaLoja.js).
const NA_LIXEIRA = { deletedAt: { not: null } };

export async function moverParaLixeira(lojaId, id, autorId) {
  const db = prismaDaLoja(lojaId);
  await buscarOrdem(db, id);
  await db.ordemServico.update({
    where: { id },
    data: { deletedAt: new Date(), excluidoPorId: autorId },
  });
}

export async function listarLixeira(lojaId, { paginacao }) {
  const db = prismaDaLoja(lojaId);
  const [ordens, total] = await db.$transaction([
    db.ordemServico.findMany({
      where: NA_LIXEIRA,
      include: { ...include, excluidoPor: { select: { nome: true } } },
      orderBy: [{ deletedAt: "desc" }, { id: "desc" }],
      skip: paginacao.skip,
      take: paginacao.take,
    }),
    db.ordemServico.count({ where: NA_LIXEIRA }),
  ]);
  return respostaPaginada(ordens.map(semSenhaAparelho), total, paginacao);
}

export async function restaurar(lojaId, id) {
  const db = prismaDaLoja(lojaId);
  const ordem = await db.ordemServico.findFirst({
    where: { id, ...NA_LIXEIRA },
    include: { cliente: { select: { nome: true, deletedAt: true } } },
  });
  if (!ordem) throw new ErroApp(404, "Ordem não encontrada na lixeira.");
  // Sem isso, a OS voltaria apontando para um cliente que não aparece em lugar nenhum.
  if (ordem.cliente.deletedAt) {
    throw new ErroApp(
      409,
      `O cliente ${ordem.cliente.nome} está na lixeira. Restaure o cliente primeiro.`,
    );
  }

  const restaurada = await db.ordemServico.update({
    where: { id, ...NA_LIXEIRA },
    data: { deletedAt: null, excluidoPorId: null },
    include,
  });
  return semSenhaAparelho(restaurada);
}

// Tudo o que o PDF precisa: OS, cliente completo, técnico e dados da loja.
export async function dadosDoComprovante(lojaId, id) {
  return buscarOrdem(prismaDaLoja(lojaId), id, {
    cliente: true,
    tecnico: { select: { nome: true } },
    loja: true,
  });
}

// Sem lojaId (só o SUPERADMIN chega aqui assim), consolida todas as lojas.
// O acesso global não tem o filtro da lixeira, por isso o where explícito.
export async function resumo(lojaId) {
  const db = lojaId ? prismaDaLoja(lojaId) : prismaDeTodasAsLojas;
  const ativos = { deletedAt: null };
  const agora = new Date();
  const [porStatus, total, clientes, ...porSituacao] = await Promise.all([
    db.ordemServico.groupBy({ by: ["status"], where: ativos, _count: { _all: true } }),
    db.ordemServico.count({ where: ativos }),
    db.cliente.count({ where: ativos }),
    ...SITUACOES.map((situacao) =>
      db.ordemServico.count({ where: { ...ativos, ...filtroDaSituacao(situacao, agora) } }),
    ),
  ]);
  return {
    total,
    clientes,
    porStatus: Object.fromEntries(porStatus.map((item) => [item.status, item._count._all])),
    // { em_andamento, atrasadas, paradas }: as mesmas contas do filtro ?situacao= da lista.
    porSituacao: Object.fromEntries(SITUACOES.map((situacao, i) => [situacao, porSituacao[i]])),
  };
}

// Soma do total (já com descontos) das OS entregues, mês a mês, pela data de entrega.
// Devolve todos os meses do período, inclusive os sem entrega (valor 0).
export async function faturamentoMensal(lojaId, quantidadeDeMeses = 12) {
  const meses = ultimosMeses(quantidadeDeMeses);
  // Meia-noite UTC do 1º mês vem antes da meia-noite de São Paulo, então a busca
  // nunca perde uma entrega do período; o que cair antes dele é descartado abaixo.
  const entregues = await prismaDaLoja(lojaId).ordemServico.findMany({
    where: { status: "ENTREGUE", dataEntrega: { gte: new Date(`${meses[0]}-01T00:00:00Z`) } },
    select: { dataEntrega: true, valorTotal: true },
  });

  // Soma em centavos (inteiros), sem erro de arredondamento de ponto flutuante.
  const centavosPorMes = new Map(meses.map((mes) => [mes, 0]));
  for (const { dataEntrega, valorTotal } of entregues) {
    const mes = mesEmSaoPaulo(dataEntrega);
    if (centavosPorMes.has(mes)) {
      centavosPorMes.set(mes, centavosPorMes.get(mes) + Math.round(Number(valorTotal) * 100));
    }
  }
  return meses.map((mes) => ({ mes, valor: centavosPorMes.get(mes) / 100 }));
}
