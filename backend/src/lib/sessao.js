import jwt from "jsonwebtoken";
import { prisma } from "./prisma.js";
import { env } from "./env.js";

// Regras da sessão de login:
// - dura no máximo SESSAO_DURACAO_HORAS a partir do login (um expediente);
// - cai depois de SESSAO_INATIVIDADE_MINUTOS sem nenhuma requisição;
// - sair, trocar ou redefinir a senha e desativar o usuário ou a loja encerram
//   a sessão no banco, e o token dela deixa de valer na hora.
// O token (JWT) leva só o id do usuário (sub) e o id da sessão (jti):
// o resto é conferido no banco a cada requisição (middlewares/auth.js).

const MINUTO_MS = 60 * 1000;
const DURACAO_MS = env.SESSAO_DURACAO_HORAS * 60 * MINUTO_MS;
const INATIVIDADE_MS = env.SESSAO_INATIVIDADE_MINUTOS * MINUTO_MS;
// Gravar o último uso a cada requisição seria uma escrita no banco por clique:
// basta atualizar quando o registro tiver mais de um minuto.
const INTERVALO_DO_REGISTRO_DE_USO_MS = MINUTO_MS;

export const MENSAGENS_DE_FIM = {
  encerrada: "Sua sessão foi encerrada. Entre novamente.",
  expirada: "Sua sessão expirou. Entre novamente.",
  inativa: "Sua sessão expirou por inatividade. Entre novamente.",
};

// O que o frontend precisa para encerrar a sessão na tela no mesmo momento que a API.
// Em segundos restantes, e não numa data: o relógio do computador da loja pode estar errado.
export function infoDaSessao(sessao, agora = new Date()) {
  const restanteMs = sessao.criadaEm.getTime() + DURACAO_MS - agora.getTime();
  return {
    segundosParaExpirar: Math.max(0, Math.floor(restanteMs / 1000)),
    inatividadeMinutos: env.SESSAO_INATIVIDADE_MINUTOS,
  };
}

// Por que a sessão não vale mais, ou null se ela ainda vale.
export function motivoDoFim(sessao, agora = new Date()) {
  if (!sessao || sessao.encerradaEm) return MENSAGENS_DE_FIM.encerrada;
  if (agora - sessao.criadaEm >= DURACAO_MS) return MENSAGENS_DE_FIM.expirada;
  if (agora - sessao.ultimoUsoEm >= INATIVIDADE_MS) return MENSAGENS_DE_FIM.inativa;
  return null;
}

// Sessões que não valem mais (encerradas, vencidas ou paradas), para a limpeza no login.
function filtroDasQueNaoValem(agora) {
  return [
    { encerradaEm: { not: null } },
    { criadaEm: { lte: new Date(agora - DURACAO_MS) } },
    { ultimoUsoEm: { lte: new Date(agora - INATIVIDADE_MS) } },
  ];
}

// Chamado no login. Aproveita para apagar as sessões antigas do usuário,
// para a tabela não crescer sem fim.
export async function abrirSessao(usuarioId) {
  const agora = new Date();
  await prisma.sessao.deleteMany({ where: { usuarioId, OR: filtroDasQueNaoValem(agora) } });
  // Horários pelo relógio da API, o mesmo usado em motivoDoFim (não o do banco).
  const sessao = await prisma.sessao.create({
    data: { usuarioId, criadaEm: agora, ultimoUsoEm: agora },
  });
  const token = jwt.sign({}, env.JWT_SECRET, {
    subject: usuarioId,
    jwtid: sessao.id,
    expiresIn: env.SESSAO_DURACAO_HORAS * 60 * 60,
  });
  return { token, sessao: infoDaSessao(sessao) };
}

export async function registrarUso(sessao, agora = new Date()) {
  if (agora - sessao.ultimoUsoEm < INTERVALO_DO_REGISTRO_DE_USO_MS) return;
  await prisma.sessao.update({ where: { id: sessao.id }, data: { ultimoUsoEm: agora } });
}

// "Sair": encerra só a sessão informada.
export function encerrarSessao(id) {
  return prisma.sessao.updateMany({
    where: { id, encerradaEm: null },
    data: { encerradaEm: new Date() },
  });
}

// Encerra as sessões abertas de um usuário (exceto, se informada, a sessão atual).
// db: passe a transação (tx) para encerrar junto com a alteração que motivou.
export function encerrarSessoesDoUsuario(usuarioId, { exceto, db = prisma } = {}) {
  return db.sessao.updateMany({
    where: { usuarioId, encerradaEm: null, ...(exceto && { id: { not: exceto } }) },
    data: { encerradaEm: new Date() },
  });
}

export function encerrarSessoesDaLoja(lojaId, { db = prisma } = {}) {
  return db.sessao.updateMany({
    where: { usuario: { lojaId }, encerradaEm: null },
    data: { encerradaEm: new Date() },
  });
}
