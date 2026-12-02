import { prismaDeTodasAsLojas as prisma } from "../lib/prismaLoja.js";
import { ErroApp } from "../lib/erros.js";
import { conferirSenha, criptografarSenha } from "../lib/senha.js";
import {
  abrirSessao,
  encerrarSessao,
  encerrarSessoesDoUsuario,
  infoDaSessao,
} from "../lib/sessao.js";

// Hash usado quando o e-mail não existe: o bcrypt roda do mesmo jeito,
// então o tempo de resposta não revela quais e-mails estão cadastrados.
// Mesmo custo dos hashes reais, para o tempo ser equivalente.
const HASH_FALSO = await criptografarSenha("senha-inexistente");

const LOJA_DA_SESSAO = { select: { id: true, nome: true, ativa: true } };

function semSenha({ senha: _senha, ...usuario }) {
  return usuario;
}

// O login não depende de loja: é o próprio usuário que define a loja da sessão.
// Com senha temporária o login funciona, mas a API só libera a troca de senha
// (user.trocarSenha = true avisa o frontend).
export async function autenticar(email, senha) {
  const usuario = await prisma.user.findUnique({
    where: { email },
    include: { loja: LOJA_DA_SESSAO },
  });

  const senhaOk = await conferirSenha(senha, usuario?.senha ?? HASH_FALSO);
  if (!usuario || !senhaOk) throw new ErroApp(401, "E-mail ou senha incorretos.");

  // Só depois de confirmar a senha informamos que o usuário ou a loja estão desativados.
  // Mesmas regras do authMiddleware.
  if (!usuario.ativo) {
    throw new ErroApp(403, "Este usuário está desativado. Fale com o administrador da loja.");
  }
  if (usuario.role !== "SUPERADMIN" && !usuario.loja?.ativa) {
    throw new ErroApp(403, "Esta loja está desativada.");
  }

  const { token, sessao } = await abrirSessao(usuario.id);
  return { user: semSenha(usuario), token, sessao };
}

// Usuário logado e os prazos da sessão atual (req.sessao, do authMiddleware).
export async function sessaoAtual(usuarioId, sessao) {
  const usuario = await prisma.user.findUnique({
    where: { id: usuarioId },
    include: { loja: LOJA_DA_SESSAO },
  });
  if (!usuario) throw new ErroApp(404, "Usuário não encontrado.");
  return { user: semSenha(usuario), sessao: infoDaSessao(sessao) };
}

export function sair(sessaoId) {
  return encerrarSessao(sessaoId);
}

// O próprio usuário troca a senha. Pede a atual para que uma sessão esquecida
// aberta não baste para tomar a conta. Também encerra a senha temporária.
// As outras sessões dele (outros aparelhos) são encerradas; a atual continua.
export async function trocarSenha(id, { senhaAtual, novaSenha }, sessaoAtualId) {
  const usuario = await prisma.user.findUnique({ where: { id } });
  if (!usuario || !(await conferirSenha(senhaAtual, usuario.senha))) {
    throw new ErroApp(400, "A senha atual está incorreta.");
  }
  if (senhaAtual === novaSenha) {
    throw new ErroApp(400, "A nova senha precisa ser diferente da atual.");
  }

  const hash = await criptografarSenha(novaSenha);
  const atualizado = await prisma.$transaction(async (tx) => {
    await encerrarSessoesDoUsuario(id, { exceto: sessaoAtualId, db: tx });
    return tx.user.update({
      where: { id },
      data: { senha: hash, trocarSenha: false },
      include: { loja: LOJA_DA_SESSAO },
    });
  });
  return semSenha(atualizado);
}
