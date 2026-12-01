import { useState } from "react";

// Tema da interface: "claro", "escuro" ou "sistema" (segue o celular/computador).
// A escolha fica neste navegador. O index.html aplica o tema salvo antes do
// React carregar, para a tela não piscar branca; mantenha a chave igual lá.
const CHAVE = "os.tema";
export const TEMAS = ["claro", "escuro", "sistema"];

const sistemaEscuro = () => window.matchMedia("(prefers-color-scheme: dark)");

// O localStorage pode estar bloqueado (aba anônima, política do navegador).
function lerTemaSalvo() {
  try {
    const tema = localStorage.getItem(CHAVE);
    return TEMAS.includes(tema) ? tema : "sistema";
  } catch {
    return "sistema";
  }
}

function salvarTema(tema) {
  try {
    localStorage.setItem(CHAVE, tema);
  } catch {
    // Sem armazenamento: o tema vale só até recarregar a página.
  }
}

function aplicarTema(tema) {
  const escuro = tema === "escuro" || (tema === "sistema" && sistemaEscuro().matches);
  document.documentElement.classList.toggle("dark", escuro);
}

// Chamado uma vez no main.jsx: com "sistema", acompanha a troca de tema do aparelho.
export function iniciarTema() {
  aplicarTema(lerTemaSalvo());
  sistemaEscuro().addEventListener("change", () => {
    if (lerTemaSalvo() === "sistema") aplicarTema("sistema");
  });
}

export function useTema() {
  const [tema, setEstado] = useState(lerTemaSalvo);

  function setTema(novo) {
    salvarTema(novo);
    aplicarTema(novo);
    setEstado(novo);
  }

  return { tema, setTema };
}
