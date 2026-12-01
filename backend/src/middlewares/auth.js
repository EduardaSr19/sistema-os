import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma.js";
import { env } from "../lib/env.js";

// Verifica o JWT e confirma no banco que o usuário ainda existe e que a loja dele está ativa.
// Assim, desativar uma loja ou mudar o perfil de alguém vale na hora, sem esperar o token expirar.
// Popula req.user com { id, role, lojaId } lidos do banco (não do token).
//
// Quem está com senha temporária (redefinida por um admin) recebe 403 em tudo,
// exceto nas rotas montadas com authMiddlewareComSenhaTemporaria (ver o fim do arquivo).
// O bloqueio é o padrão: uma rota nova já nasce protegida.
function criarAuthMiddleware({ aceitaSenhaTemporaria }) {
  return (req, res, next) => autenticarRequisicao(req, res, next, aceitaSenhaTemporaria);
}

async function autenticarRequisicao(req, res, next, aceitaSenhaTemporaria) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: "Token não informado." });

  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token)
    return res.status(401).json({ error: "Formato de token inválido." });

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: "Token inválido ou expirado." });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        role: true,
        lojaId: true,
        trocarSenha: true,
        ativo: true,
        loja: { select: { ativa: true } },
      },
    });
    if (!user) return res.status(401).json({ error: "Usuário não encontrado." });

    // Desativar alguém encerra também as sessões que já estavam abertas.
    if (!user.ativo) return res.status(401).json({ error: "Este usuário está desativado." });

    // 401 (e não 403) para o frontend encerrar a sessão e voltar ao login.
    if (user.role !== "SUPERADMIN" && !user.loja?.ativa)
      return res.status(401).json({ error: "Esta loja está desativada." });

    if (user.trocarSenha && !aceitaSenhaTemporaria) {
      return res.status(403).json({
        error: "Crie uma senha nova para continuar.",
        codigo: "TROCAR_SENHA",
      });
    }

    req.user = { id: user.id, role: user.role, lojaId: user.lojaId };
    return next();
  } catch (err) {
    return next(err);
  }
}

export const authMiddleware = criarAuthMiddleware({ aceitaSenhaTemporaria: false });
// Só para /auth/me e /auth/senha: com senha temporária, o usuário precisa
// conseguir carregar a sessão e criar a senha nova.
export const authMiddlewareComSenhaTemporaria = criarAuthMiddleware({
  aceitaSenhaTemporaria: true,
});

// Restringe a rota a determinados roles.
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) return res.status(403).json({ error: "Acesso negado." });
    return next();
  };
}

// Ações de gestão dentro da loja (ex.: excluir OS e clientes). O TECNICO não tem acesso.
export const requireAdminLoja = requireRole("ADMIN_LOJA", "SUPERADMIN");

// Middleware de tenant: injeta lojaId em todas as queries da loja.
// SUPERADMIN pode passar ?lojaId=xxx para inspecionar uma loja específica.
// Para rotas que precisam de loja obrigatória, use requireTenant.
export function tenantMiddleware(req, res, next) {
  if (req.user.role === "SUPERADMIN") {
    req.lojaId = req.query.lojaId || null;
  } else {
    req.lojaId = req.user.lojaId;
  }
  return next();
}

// Garante que há uma loja no contexto (bloqueia SUPERADMIN sem ?lojaId).
export function requireTenant(req, res, next) {
  if (!req.lojaId)
    return res.status(400).json({ error: "lojaId é obrigatório para esta operação." });
  return next();
}
