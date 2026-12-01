import { Router } from "express";
import { atualizar, buscar } from "../controllers/configuracaoController.js";
import {
  authMiddleware,
  tenantMiddleware,
  requireTenant,
  requireAdminLoja,
} from "../middlewares/auth.js";

const router = Router();
router.use(authMiddleware, tenantMiddleware, requireTenant);

// Toda a equipe lê (o formulário de OS nova usa os padrões); só o admin altera.
router.get("/", buscar);
router.put("/", requireAdminLoja, atualizar);
export default router;
