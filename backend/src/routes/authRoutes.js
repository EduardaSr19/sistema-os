import { Router } from "express";
import { login, me, trocarSenha } from "../controllers/authController.js";
import { authMiddlewareComSenhaTemporaria } from "../middlewares/auth.js";

const router = Router();
router.post("/login", login);
// As duas únicas rotas liberadas para quem ainda está com senha temporária.
router.get("/me", authMiddlewareComSenhaTemporaria, me);
router.put("/senha", authMiddlewareComSenhaTemporaria, trocarSenha);
export default router;
