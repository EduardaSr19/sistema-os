import { MessageCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { linkWhatsApp, mensagemDaOrdem } from "../lib/whatsapp.js";

const VARIANTES = {
  // Topo da página da OS.
  botao: "btn-ghost",
  // Coluna de ações das listas, com aparência de link.
  texto: "inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline",
};

// Abre o WhatsApp do cliente com o aviso da OS já escrito, conforme o status
// (ex.: "Olá João, sua OS #123 está pronta para retirada.").
// Sem um telefone válido, mostra o motivo em vez do link.
export function BotaoWhatsApp({ ordem, variante = "botao" }) {
  const { user } = useAuth();
  const link = linkWhatsApp(ordem.cliente?.telefone, mensagemDaOrdem(ordem, user?.loja?.nome));

  if (!link) {
    return (
      <span
        className="text-xs text-slate-400"
        title={`Telefone do cliente inválido para WhatsApp: "${ordem.cliente?.telefone ?? ""}"`}
      >
        Sem WhatsApp
      </span>
    );
  }

  return (
    <a
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      className={VARIANTES[variante]}
      aria-label={`Avisar ${ordem.cliente?.nome ?? "o cliente"} pelo WhatsApp`}
    >
      <MessageCircle className="h-4 w-4 text-emerald-600" aria-hidden="true" />
      WhatsApp
    </a>
  );
}
