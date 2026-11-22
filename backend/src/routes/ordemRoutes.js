import { Router } from "express";
import {
  listar,
  buscarPorId,
  criar,
  atualizar,
  alterarStatus,
  remover,
  comprovante,
  resumo,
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
router.get("/:id", requireTenant, buscarPorId);
router.get("/:id/comprovante", requireTenant, comprovante);
router.post("/", requireTenant, criar);
router.put("/:id", requireTenant, atualizar);
router.patch("/:id/status", requireTenant, alterarStatus);
router.delete("/:id", requireTenant, requireAdminLoja, remover);
export default router;
