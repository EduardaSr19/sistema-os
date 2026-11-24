import { Router } from "express";
import {
  listar,
  buscarPorId,
  criar,
  atualizar,
  moverParaLixeira,
  listarLixeira,
  restaurar,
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
// Antes de "/:id", senão "lixeira" seria lido como um id.
router.get("/lixeira", requireAdminLoja, listarLixeira);
router.get("/:id", buscarPorId);
router.post("/", criar);
router.put("/:id", atualizar);
// DELETE não apaga: move para a lixeira (dá para restaurar).
router.delete("/:id", requireAdminLoja, moverParaLixeira);
router.post("/:id/restaurar", requireAdminLoja, restaurar);
export default router;
