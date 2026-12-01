import { Router } from "express";
import { atualizar, criar, listar, redefinirSenha } from "../controllers/usuarioController.js";
import {
  authMiddleware,
  tenantMiddleware,
  requireTenant,
  requireAdminLoja,
} from "../middlewares/auth.js";

// Equipe: só o admin da loja e o SUPERADMIN. O técnico não vê nem altera usuários.
const router = Router();
router.use(authMiddleware, tenantMiddleware, requireAdminLoja);

// Listar e criar precisam da loja (o SUPERADMIN informa ?lojaId=).
router.get("/", requireTenant, listar);
router.post("/", requireTenant, criar);
// Sem requireTenant: o SUPERADMIN edita e redefine a senha de qualquer usuário de loja.
router.put("/:id", atualizar);
router.post("/:id/redefinir-senha", redefinirSenha);
export default router;
