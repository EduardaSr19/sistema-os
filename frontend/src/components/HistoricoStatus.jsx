import { ArrowRight } from "lucide-react";
import { useHistoricoOrdem } from "../api/ordens.js";
import { StatusBadge } from "./StatusBadge.jsx";
import { DataRelativa } from "./ui/DataRelativa.jsx";
import { EstadoDaConsulta } from "./ui/EstadoDaConsulta.jsx";

// Linha do tempo das mudanças de status da OS: quando, quem, de qual para qual.
export function HistoricoStatus({ ordemId }) {
  const consulta = useHistoricoOrdem(ordemId);
  const registros = consulta.data ?? [];

  return (
    <section className="card p-5">
      <h2 className="mb-4 text-xs font-bold uppercase tracking-wide text-marca-600">
        Histórico de status
      </h2>
      <EstadoDaConsulta consulta={consulta} className="py-4" />
      {consulta.isSuccess && registros.length === 0 && (
        // OS criadas antes do histórico existir não têm registros anteriores.
        <p className="text-sm text-slate-400">Nenhuma mudança de status registrada.</p>
      )}
      <ol className="space-y-3">
        {registros.map((registro) => (
          <li key={registro.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <DataRelativa valor={registro.createdAt} className="w-32 shrink-0 text-slate-500" />
            <span className="flex items-center gap-2">
              {registro.statusAnterior ? (
                <>
                  <StatusBadge status={registro.statusAnterior} />
                  <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  <span className="sr-only">para</span>
                </>
              ) : (
                <span className="text-slate-500">Criada como</span>
              )}
              <StatusBadge status={registro.statusNovo} />
            </span>
            <span className="text-slate-600">
              por {registro.usuario?.nome ?? "usuário removido"}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
