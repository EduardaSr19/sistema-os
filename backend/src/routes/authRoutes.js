import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { login, me, sair, trocarSenha } from "../controllers/authController.js";
import { authMiddlewareComSenhaTemporaria } from "../middlewares/auth.js";

// Contra quem tenta adivinhar senhas: 10 tentativas por minuto para cada e-mail
// vindas do mesmo endereço. Por e-mail, e não só por endereço, porque numa loja
// todos saem pelo mesmo Wi-Fi: um não pode bloquear o login dos outros.
const limiteDeTentativas = rateLimit({
  windowMs: 60_000,
  limit: 10,
  keyGenerator: (req) => `${req.ip}|${String(req.body?.email ?? "").toLowerCase()}`,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Muitas tentativas de login. Aguarde um minuto e tente de novo." },
});

const router = Router();
router.post("/login", limiteDeTentativas, login);
// Liberadas também para quem ainda está com senha temporária.
router.get("/me", authMiddlewareComSenhaTemporaria, me);
router.post("/sair", authMiddlewareComSenhaTemporaria, sair);
router.put("/senha", authMiddlewareComSenhaTemporaria, trocarSenha);
export default router;
