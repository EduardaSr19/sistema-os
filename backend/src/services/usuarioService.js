import { prismaDaLoja, prismaDeTodasAsLojas } from "../lib/prismaLoja.js";
import { ErroApp } from "../lib/erros.js";
import { logger } from "../lib/logger.js";
import { criptografarSenha, gerarSenhaTemporaria } from "../lib/senha.js";
import { encerrarSessoesDoUsuario } from "../lib/sessao.js";

// Gestão da equipe de uma loja, pelo admin da loja ou pelo SUPERADMIN.
// lojaId: o admin só alcança a própria loja; o SUPERADMIN informa a loja (?lojaId=)
// para listar e criar, e alcança qualquer usuário para editar e redefinir senha.

const DADOS_PUBLICOS = {
  id: true,
  nome: true,
  email: true,
  role: true,
  ativo: true,
  trocarSenha: true,
};

const banco = (lojaId) => (lojaId ? prismaDaLoja(lojaId) : prismaDeTodasAsLojas);

// Busca o usuário-alvo. SUPERADMIN não se gerencia por aqui (não pertence a loja).
async function buscarUsuario(db, id) {
  const usuario = await db.user.findFirst({ where: { id }, select: DADOS_PUBLICOS });
  if (!usuario) throw new ErroApp(404, "Usuário não encontrado.");
  if (usuario.role === "SUPERADMIN") {
    throw new ErroApp(403, "Usuários SUPERADMIN não são gerenciados por esta tela.");
  }
  return usuario;
}

// Gera a senha temporária e a devolve uma única vez (o banco guarda só o hash).
// Quem recebe precisa trocá-la ao entrar.
async function senhaTemporariaGravavel() {
  const senhaTemporaria = gerarSenhaTemporaria();
  return { senhaTemporaria, hash: await criptografarSenha(senhaTemporaria) };
}

export function listar(lojaId) {
  return prismaDaLoja(lojaId).user.findMany({
    select: DADOS_PUBLICOS,
    // Ativos primeiro, depois por nome.
    orderBy: [{ ativo: "desc" }, { nome: "asc" }],
  });
}

// Novo usuário já nasce com senha temporária: o admin não escolhe a senha de ninguém.
export async function criar(lojaId, { nome, email, role }, autorId) {
  const { senhaTemporaria, hash } = await senhaTemporariaGravavel();
  const usuario = await prismaDaLoja(lojaId).user.create({
    data: { nome, email, role, senha: hash, trocarSenha: true },
    select: DADOS_PUBLICOS,
  });
  logger.info({ autorId, usuarioId: usuario.id, lojaId }, "usuário criado");
  return { usuario, senhaTemporaria };
}

// Ninguém muda o próprio perfil nem se desativa: evita a loja ficar sem admin
// por um clique errado (a própria senha se troca em "Alterar senha").
export async function atualizar(lojaId, id, dados, autorId) {
  const ehVoce = id === autorId;
  const mudaPerfil = dados.role !== undefined;
  const mudaAtivo = dados.ativo !== undefined;
  if (ehVoce && (mudaPerfil || mudaAtivo)) {
    throw new ErroApp(400, "Você não pode alterar o próprio perfil nem se desativar.");
  }

  const db = banco(lojaId);
  await buscarUsuario(db, id);
  const usuario = await db.$transaction(async (tx) => {
    // Desativar encerra as sessões abertas: reativar não as traz de volta.
    if (dados.ativo === false) await encerrarSessoesDoUsuario(id, { db: tx });
    return tx.user.update({ where: { id }, data: dados, select: DADOS_PUBLICOS });
  });
  if (mudaPerfil || mudaAtivo) {
    logger.info(
      { autorId, usuarioId: id, role: dados.role, ativo: dados.ativo },
      "usuário alterado",
    );
  }
  return usuario;
}

export async function redefinirSenha(lojaId, { usuarioId, autorId }) {
  if (usuarioId === autorId) {
    throw new ErroApp(400, 'Para trocar a sua própria senha, use "Alterar senha".');
  }
  const db = banco(lojaId);
  await buscarUsuario(db, usuarioId);

  const { senhaTemporaria, hash } = await senhaTemporariaGravavel();
  // Quem estava usando a conta (o próprio usuário ou alguém com a senha antiga) é desconectado.
  await db.$transaction(async (tx) => {
    await encerrarSessoesDoUsuario(usuarioId, { db: tx });
    await tx.user.update({ where: { id: usuarioId }, data: { senha: hash, trocarSenha: true } });
  });
  // Registro de auditoria (sem a senha).
  logger.info({ autorId, usuarioId }, "senha redefinida por um admin");
  return { senhaTemporaria };
}
