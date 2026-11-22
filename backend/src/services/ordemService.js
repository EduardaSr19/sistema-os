import { prismaDaLoja, prismaDeTodasAsLojas } from "../lib/prismaLoja.js";
import { ErroApp } from "../lib/erros.js";
import { cifrar, decifrar } from "../lib/cripto.js";
import { calcularTotais } from "../lib/totais.js";
import { respostaPaginada } from "../lib/paginacao.js";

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

export async function listar(lojaId, { status, busca, paginacao }) {
  const db = prismaDaLoja(lojaId);
  const where = {
    ...(status && { status }),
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

export async function criar(lojaId, dados) {
  const db = prismaDaLoja(lojaId);
  await validarVinculos(db, dados);

  const ordem = await db.$transaction(async (tx) => {
    const numero = await proximoNumero(tx, lojaId);
    return tx.ordemServico.create({
      data: {
        ...dados,
        senhaAparelho: senhaParaGravar(dados.senhaAparelho, dados.status),
        valorTotal: calcularTotais(dados).total,
        ...camposDoStatus(null, dados.status),
        numero,
      },
      include,
    });
  });
  return comSenhaAparelho(ordem);
}

export async function atualizar(lojaId, id, dados) {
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

  const ordem = await db.ordemServico.update({ where: { id }, data: alteracoes, include });
  return comSenhaAparelho(ordem);
}

export async function alterarStatus(lojaId, id, status) {
  const db = prismaDaLoja(lojaId);
  const existe = await buscarOrdem(db, id);
  const ordem = await db.ordemServico.update({
    where: { id },
    data: { status, ...camposDoStatus(existe.status, status) },
    include,
  });
  return comSenhaAparelho(ordem);
}

export async function remover(lojaId, id) {
  const db = prismaDaLoja(lojaId);
  await buscarOrdem(db, id);
  await db.ordemServico.delete({ where: { id } });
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
export async function resumo(lojaId) {
  const db = lojaId ? prismaDaLoja(lojaId) : prismaDeTodasAsLojas;
  const [porStatus, total, clientes] = await Promise.all([
    db.ordemServico.groupBy({ by: ["status"], _count: { _all: true } }),
    db.ordemServico.count(),
    db.cliente.count(),
  ]);
  return {
    total,
    clientes,
    porStatus: Object.fromEntries(porStatus.map((item) => [item.status, item._count._all])),
  };
}
