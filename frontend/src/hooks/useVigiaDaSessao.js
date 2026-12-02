import { useEffect } from "react";
import { api, CHAVE_DO_TOKEN } from "../api/axios.js";
import { motivoParaSair, registrarUso, ultimoUso } from "../lib/sessao.js";

// O que conta como "usando o sistema".
const EVENTOS_DE_USO = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"];
// Sem gravar a cada movimento do mouse.
const INTERVALO_DO_REGISTRO_MS = 15 * 1000;
// A API só sabe do uso quando recebe requisições. Quem passa muito tempo lendo
// ou preenchendo uma OS avisa a API a cada 5 minutos de uso.
const INTERVALO_DO_AVISO_A_API_MS = 5 * 60 * 1000;
const INTERVALO_DA_CONFERENCIA_MS = 30 * 1000;

// Enquanto houver sessão (prazos), registra o uso e sai sozinho quando ela vence
// ou fica parada (onExpirar recebe o motivo).
// Também acompanha as outras abas: sair ou entrar com outra conta numa aba vale para todas.
export function useVigiaDaSessao(prazos, onExpirar) {
  useEffect(() => {
    if (!prazos) return undefined;
    let ultimoAvisoAApi = Date.now();

    function aoUsar() {
      const agora = Date.now();
      if (agora - ultimoUso() < INTERVALO_DO_REGISTRO_MS) return;
      registrarUso(agora);
      if (agora - ultimoAvisoAApi >= INTERVALO_DO_AVISO_A_API_MS) {
        ultimoAvisoAApi = agora;
        // Se a sessão já tiver caído na API, o 401 leva ao login (api/axios.js).
        api.get("/auth/me").catch(() => {});
      }
    }

    function conferir() {
      const motivo = motivoParaSair(prazos);
      if (motivo) onExpirar(motivo);
    }

    // Ao voltar para a aba (ou o computador sair da suspensão), confere na hora:
    // em segundo plano o navegador atrasa os timers.
    function aoVoltarParaAba() {
      if (document.visibilityState === "visible") conferir();
    }

    function aoMudarEmOutraAba(evento) {
      if (evento.key !== CHAVE_DO_TOKEN) return;
      // Saiu, ou entrou com outra conta, em outra aba: esta não continua com a sessão antiga.
      window.location.href = evento.newValue ? "/" : "/login";
    }

    registrarUso();
    EVENTOS_DE_USO.forEach((evento) =>
      window.addEventListener(evento, aoUsar, { passive: true })
    );
    document.addEventListener("visibilitychange", aoVoltarParaAba);
    window.addEventListener("storage", aoMudarEmOutraAba);
    const relogio = setInterval(conferir, INTERVALO_DA_CONFERENCIA_MS);

    return () => {
      EVENTOS_DE_USO.forEach((evento) => window.removeEventListener(evento, aoUsar));
      document.removeEventListener("visibilitychange", aoVoltarParaAba);
      window.removeEventListener("storage", aoMudarEmOutraAba);
      clearInterval(relogio);
    };
  }, [prazos, onExpirar]);
}
