import { lazy } from "react";

const CHAVE_RECARGA = "os.recarregouPorVersaoNova";
const INTERVALO_MINIMO_MS = 10_000;

// Depois de um deploy, os arquivos antigos de cada página deixam de existir.
// Quem estava com o sistema aberto pede um arquivo que sumiu: recarregar busca
// a versão nova. O intervalo evita recarregar em loop se o erro for outro
// (ex.: sem internet), e aí o erro segue para o LimiteDeErro.
function recarregarUmaVez() {
  try {
    const ultima = Number(sessionStorage.getItem(CHAVE_RECARGA)) || 0;
    if (Date.now() - ultima < INTERVALO_MINIMO_MS) return false;
    sessionStorage.setItem(CHAVE_RECARGA, String(Date.now()));
  } catch {
    return false; // sem sessionStorage, não há como evitar o loop
  }
  window.location.reload();
  return true;
}

// Carrega a página só quando a rota é acessada (lazy loading), a partir do
// export nomeado dela. Ex.: carregarPagina(() => import("../pages/Lojas.jsx"), "Lojas")
export function carregarPagina(importar, nomeDoExport) {
  return lazy(() =>
    importar().then(
      (modulo) => ({ default: modulo[nomeDoExport] }),
      (erro) => {
        // Enquanto a página recarrega, não renderiza nada.
        if (recarregarUmaVez()) return new Promise(() => {});
        throw erro;
      }
    )
  );
}
