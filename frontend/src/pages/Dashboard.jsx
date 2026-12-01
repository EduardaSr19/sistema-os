import { Link } from "react-router-dom";
import { CalendarX, ClipboardList, Hourglass, Users, Wrench } from "lucide-react";
import { useFaturamentoMensal, useOrdens, useResumoOrdens } from "../api/ordens.js";
import { useAuth } from "../context/AuthContext.jsx";
import { SITUACAO_CONFIG, STATUS_CONFIG, STATUS_LIST } from "../lib/status.js";
import { GraficoFaturamento } from "../components/GraficoFaturamento.jsx";
import { LinkNovaOrdem } from "../components/LinkNovaOrdem.jsx";
import { StatusBadge } from "../components/StatusBadge.jsx";
import { DataRelativa } from "../components/ui/DataRelativa.jsx";
import { EstadoDaConsulta } from "../components/ui/EstadoDaConsulta.jsx";
import { EstadoVazio } from "../components/ui/EstadoVazio.jsx";

const QTD_RECENTES = 5;

// Aparência do card. "alerta" e "atencao" só se acendem quando há o que resolver.
const TONS = {
  destaque: "ring-2 ring-marca-500",
  alerta: "ring-2 ring-rose-300 bg-rose-50",
  atencao: "ring-2 ring-amber-300 bg-amber-50",
  neutro: "",
};

export function Dashboard() {
  const { isAdminLoja } = useAuth();
  const resumo = useResumoOrdens();
  const recentes = useOrdens({ porPagina: QTD_RECENTES });
  // Faturamento é só do admin: para o técnico a consulta nem é feita.
  const faturamento = useFaturamentoMensal({ habilitado: isAdminLoja });

  const dados = resumo.data;
  const porStatus = dados?.porStatus ?? {};
  const porSituacao = dados?.porSituacao ?? {};
  const ordensRecentes = recentes.data?.itens ?? [];
  // "—" enquanto carrega, para não mostrar um 0 que ainda não é verdade.
  const numero = (valor) => (dados ? (valor ?? 0) : "—");
  const tomSeHouver = (valor, tom) => (valor > 0 ? tom : "neutro");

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

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <CardIndicador
          titulo={SITUACAO_CONFIG.em_andamento.label}
          valor={numero(porSituacao.em_andamento)}
          icone={Wrench}
          para="/ordens?situacao=em_andamento"
          tom="destaque"
        />
        <CardIndicador
          titulo={SITUACAO_CONFIG.atrasadas.label}
          descricao={SITUACAO_CONFIG.atrasadas.descricao}
          valor={numero(porSituacao.atrasadas)}
          icone={CalendarX}
          para="/ordens?situacao=atrasadas"
          tom={tomSeHouver(porSituacao.atrasadas, "alerta")}
        />
        <CardIndicador
          titulo={SITUACAO_CONFIG.paradas.label}
          descricao={SITUACAO_CONFIG.paradas.descricao}
          valor={numero(porSituacao.paradas)}
          icone={Hourglass}
          para="/ordens?situacao=paradas"
          tom={tomSeHouver(porSituacao.paradas, "atencao")}
        />
        <CardIndicador
          titulo="Total de ordens"
          valor={numero(dados?.total)}
          icone={ClipboardList}
          para="/ordens"
        />
        <CardIndicador
          titulo="Clientes"
          valor={numero(dados?.clientes)}
          icone={Users}
          para="/clientes"
        />
      </div>

      <div className="card p-5">
        <h2 className="mb-4 font-display text-lg font-semibold text-slate-900">Por status</h2>
        <div className="flex flex-wrap gap-2">
          {STATUS_LIST.map((status) => (
            <Link
              key={status}
              to={`/ordens?status=${status}`}
              className={`rounded-lg px-3 py-2 text-sm ring-1 transition hover:shadow-sm hover:brightness-95 ${STATUS_CONFIG[status].classe}`}
            >
              <span className="font-semibold">{porStatus[status] || 0}</span>{" "}
              {STATUS_CONFIG[status].label}
            </Link>
          ))}
        </div>
      </div>

      {isAdminLoja &&
        (faturamento.data ? (
          <GraficoFaturamento meses={faturamento.data} />
        ) : (
          <div className="card">
            <EstadoDaConsulta consulta={faturamento} />
          </div>
        ))}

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

// Card do painel que leva para a lista já filtrada.
function CardIndicador({ titulo, descricao, valor, icone: Icone, para, tom = "neutro" }) {
  return (
    <Link
      to={para}
      className={`card block p-5 transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-500 ${TONS[tom]}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{titulo}</p>
        <Icone className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
      </div>
      <p className="mt-2 font-display text-3xl font-bold text-slate-900">{valor}</p>
      {descricao && <p className="mt-1 text-xs text-slate-500">{descricao}</p>}
    </Link>
  );
}
