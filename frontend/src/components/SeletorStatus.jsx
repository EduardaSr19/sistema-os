import { useAlterarStatus } from "../api/ordens.js";
import { mensagemDeErro } from "../lib/formatos.js";
import { STATUS_CONFIG, STATUS_LIST } from "../lib/status.js";
import { useAviso } from "./ui/Avisos.jsx";

// Troca o status da OS na hora (sem precisar salvar o formulário).
// A cor acompanha o status escolhido.
export function SeletorStatus({ ordem, className = "" }) {
  const alterarStatus = useAlterarStatus();
  const aviso = useAviso();

  function alterar(status) {
    alterarStatus.mutate(
      { id: ordem.id, status },
      {
        onSuccess: () => aviso.sucesso(`OS #${ordem.numero}: ${STATUS_CONFIG[status].label}.`),
        onError: (erro) => aviso.erro(mensagemDeErro(erro, "Não foi possível alterar o status.")),
      }
    );
  }

  return (
    <select
      aria-label={`Status da OS #${ordem.numero}`}
      value={ordem.status}
      disabled={alterarStatus.isPending}
      onChange={(e) => alterar(e.target.value)}
      className={`rounded-lg px-2 py-1 text-xs font-semibold ring-1 disabled:opacity-60 ${STATUS_CONFIG[ordem.status]?.classe ?? ""} ${className}`}
    >
      {STATUS_LIST.map((status) => (
        <option key={status} value={status}>
          {STATUS_CONFIG[status].label}
        </option>
      ))}
    </select>
  );
}
