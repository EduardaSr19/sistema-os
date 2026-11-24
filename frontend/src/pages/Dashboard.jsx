import { Link } from "react-router-dom";
import { Wrench } from "lucide-react";
import { useOrdens, useResumoOrdens } from "../api/ordens.js";
import { STATUS_CONFIG, STATUS_EM_ANDAMENTO, STATUS_LIST } from "../lib/status.js";
import { LinkNovaOrdem } from "../components/LinkNovaOrdem.jsx";
import { StatusBadge } from "../components/StatusBadge.jsx";
import { DataRelativa } from "../components/ui/DataRelativa.jsx";
import { EstadoDaConsulta } from "../components/ui/EstadoDaConsulta.jsx";
import { EstadoVazio } from "../components/ui/EstadoVazio.jsx";

const QTD_RECENTES = 5;

export function Dashboard() {
  const resumo = useResumoOrdens();
  const recentes = useOrdens({ porPagina: QTD_RECENTES });
  const porStatus = resumo.data?.porStatus ?? {};
  const ordensRecentes = recentes.data?.itens ?? [];

  const emAndamento = resumo.data
    ? STATUS_EM_ANDAMENTO.reduce((soma, status) => soma + (porStatus[status] || 0), 0)
    : "—";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold text-slate-900">Painel</h1>
        <LinkNovaOrdem />
      </div>

      {resumo.isError && (
        <div className="card">
          <EstadoDaConsulta consulta={resumo} />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card titulo="Em andamento" valor={emAndamento} destaque />
        <Card titulo="Total de ordens" valor={resumo.data?.total ?? "—"} />
        <Card titulo="Clientes" valor={resumo.data?.clientes ?? "—"} />
      </div>

      <div className="card p-5">
        <h2 className="mb-4 font-display text-lg font-semibold text-slate-900">Por status</h2>
        <div className="flex flex-wrap gap-2">
          {STATUS_LIST.map((status) => (
            <div
              key={status}
              className={`rounded-lg px-3 py-2 text-sm ring-1 ${STATUS_CONFIG[status].classe}`}
            >
              <span className="font-semibold">{porStatus[status] || 0}</span>{" "}
              {STATUS_CONFIG[status].label}
            </div>
          ))}
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <h2 className="font-display text-lg font-semibold text-slate-900">Ordens recentes</h2>
          <Link to="/ordens" className="text-sm font-medium text-marca-600">
            Ver todas
          </Link>
        </div>
        <EstadoDaConsulta consulta={recentes} />
        {recentes.isSuccess && ordensRecentes.length === 0 && (
          <EstadoVazio
            icone={Wrench}
            titulo="Nenhuma ordem de serviço ainda"
            descricao="As últimas ordens abertas aparecem aqui."
            acao={<LinkNovaOrdem />}
          />
        )}
        <ul className="divide-y divide-slate-100">
          {ordensRecentes.map((ordem) => (
            <li key={ordem.id}>
              <Link
                to={`/ordens/${ordem.id}`}
                className="flex items-center justify-between px-5 py-3 hover:bg-slate-50"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    #{ordem.numero} · {ordem.marca} {ordem.modelo}
                  </p>
                  <p className="text-xs text-slate-500">
                    {ordem.cliente?.nome} · <DataRelativa valor={ordem.dataEntrada} />
                  </p>
                </div>
                <StatusBadge status={ordem.status} />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Card({ titulo, valor, destaque }) {
  return (
    <div className={`card p-5 ${destaque ? "ring-2 ring-marca-500" : ""}`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{titulo}</p>
      <p className="mt-2 font-display text-3xl font-bold text-slate-900">{valor}</p>
    </div>
  );
}
