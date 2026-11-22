import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prismaDeTodasAsLojas as prisma } from "../lib/prismaLoja.js";
import { ErroApp } from "../lib/erros.js";
import { env } from "../lib/env.js";

// Hash usado quando o e-mail não existe: o bcrypt roda do mesmo jeito,
// então o tempo de resposta não revela quais e-mails estão cadastrados.
// Mesmo custo (12) dos hashes reais, para o tempo ser equivalente.
const HASH_FALSO = bcrypt.hashSync("senha-inexistente", 12);

function semSenha({ senha, ...usuario }) {
  return usuario;
}

export function gerarToken(usuario) {
  return jwt.sign({ role: usuario.role, lojaId: usuario.lojaId ?? null }, env.JWT_SECRET, {
    subject: usuario.id,
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

// O login não depende de loja: é o próprio usuário que define a loja da sessão.
export async function autenticar(email, senha) {
  const usuario = await prisma.user.findUnique({
    where: { email },
    include: { loja: { select: { id: true, nome: true, ativa: true } } },
  });

  const senhaOk = await bcrypt.compare(senha, usuario?.senha ?? HASH_FALSO);
  if (!usuario || !senhaOk) throw new ErroApp(401, "E-mail ou senha incorretos.");

  // Só depois de confirmar a senha informamos que a loja está desativada.
  // Mesma regra do authMiddleware: fora o SUPERADMIN, exige loja ativa.
  if (usuario.role !== "SUPERADMIN" && !usuario.loja?.ativa) {
    throw new ErroApp(403, "Esta loja está desativada.");
  }

  return { user: semSenha(usuario), token: gerarToken(usuario) };
}

export async function buscarUsuario(id) {
  const usuario = await prisma.user.findUnique({
    where: { id },
    include: { loja: { select: { id: true, nome: true } } },
  });
  if (!usuario) throw new ErroApp(404, "Usuário não encontrado.");
  return semSenha(usuario);
}
