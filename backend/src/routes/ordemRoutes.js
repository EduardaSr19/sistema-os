import { Router } from "express";
import {
  listar,
  buscarPorId,
  criar,
  atualizar,
  alterarStatus,
  moverParaLixeira,
  listarLixeira,
  restaurar,
  comprovante,
  historico,
  resumo,
  faturamentoMensal,
} from "../controllers/ordemController.js";
import {
  authMiddleware,
  tenantMiddleware,
  requireTenant,
  requireAdminLoja,
} from "../middlewares/auth.js";

const router = Router();
router.use(authMiddleware, tenantMiddleware);

// Único endpoint que aceita SUPERADMIN sem ?lojaId: consolida todas as lojas.
router.get("/resumo", resumo);

// Demais rotas operam sobre uma loja específica.
router.get("/", requireTenant, listar);
// Antes de "/:id", senão "lixeira" seria lido como um id.
router.get("/lixeira", requireTenant, requireAdminLoja, listarLixeira);
// Faturamento é informação do dono da loja: o técnico não vê.
router.get("/faturamento-mensal", requireTenant, requireAdminLoja, faturamentoMensal);
router.get("/:id", requireTenant, buscarPorId);
router.get("/:id/comprovante", requireTenant, comprovante);
router.get("/:id/historico", requireTenant, historico);
router.post("/", requireTenant, criar);
router.put("/:id", requireTenant, atualizar);
router.patch("/:id/status", requireTenant, alterarStatus);
// DELETE não apaga: move para a lixeira (dá para restaurar).
router.delete("/:id", requireTenant, requireAdminLoja, moverParaLixeira);
router.post("/:id/restaurar", requireTenant, requireAdminLoja, restaurar);
export default router;
