import { useEffect } from "react";
import { useAuth } from "../context/AuthContext.jsx";

// Título padrão do index.html, usado fora da sessão (ex.: tela de login).
const TITULO_PADRAO = document.title;

// Título da aba do navegador com o nome da loja, ex.: "Loja do João · Ordens de serviço".
// Não desenha nada: só acompanha a sessão.
export function TituloDaAba() {
  const { user } = useAuth();
  const nome = user?.role === "SUPERADMIN" ? "Super Admin" : user?.loja?.nome;

  useEffect(() => {
    document.title = nome ? `${nome} · Ordens de serviço` : TITULO_PADRAO;
  }, [nome]);

  return null;
}
