import { Router } from "express";
import {
  listar,
  buscarPorId,
  criar,
  atualizar,
  remover,
} from "../controllers/clienteController.js";
import {
  authMiddleware,
  tenantMiddleware,
  requireTenant,
  requireAdminLoja,
} from "../middlewares/auth.js";

const router = Router();
router.use(authMiddleware, tenantMiddleware, requireTenant);
router.get("/", listar);
router.get("/:id", buscarPorId);
router.post("/", criar);
router.put("/:id", atualizar);
router.delete("/:id", requireAdminLoja, remover);
export default router;
