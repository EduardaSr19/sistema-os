import { Link } from "react-router-dom";
import { Store } from "lucide-react";
import { useResumoGeral } from "../api/lojas.js";
import { moeda } from "../lib/formatos.js";
import { STATUS_CONFIG, STATUS_EM_ANDAMENTO } from "../lib/status.js";
import { EstadoVazio } from "../components/ui/EstadoVazio.jsx";
import { Celula, Tabela } from "../components/ui/Tabela.jsx";

const COLUNAS = [
  { titulo: "Loja" },
  { titulo: "Clientes", direita: true },
  { titulo: "Ordens", direita: true },
  { titulo: "Em andamento", direita: true },
  { titulo: "Faturamento", direita: true },
];

function somarStatus(porStatus, lista) {
  return lista.reduce((soma, status) => soma + (porStatus?.[status] || 0), 0);
}

export function DashboardSuperAdmin() {
  const consulta = useResumoGeral();
  const totais = consulta.data?.totais;
  const lojas = consulta.data?.lojas ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold text-slate-900">Painel geral</h1>
        <Link to="/lojas" className="btn-primary">
          Gerenciar lojas
        </Link>
      </div>

      {/* Totais consolidados */}
      <div className="grid gap-4 sm:grid-cols-4">
        <CardMetrica titulo="Lojas ativas" valor={consulta.data ? lojas.length : "—"} />
        <CardMetrica titulo="Total de ordens" valor={totais?.ordens ?? "—"} />
        <CardMetrica titulo="Clientes" valor={totais?.clientes ?? "—"} />
        <CardMetrica
          titulo="Faturamento total"
          valor={totais ? moeda(totais.faturamento) : "—"}
          destaque
        />
      </div>

      <div>
        <h2 className="mb-3 font-display text-lg font-semibold text-slate-900">Lojas</h2>
        <Tabela
          colunas={COLUNAS}
          consulta={consulta}
          itens={lojas}
          vazio={
            <EstadoVazio
              icone={Store}
              titulo="Nenhuma loja ativa"
              descricao="Cadastre uma loja ou reative uma existente para ver os números aqui."
              acao={
                <Link to="/lojas" className="btn-primary">
                  Gerenciar lojas
                </Link>
              }
            />
          }
          linha={(loja) => {
            const emAndamento = somarStatus(loja.porStatus, STATUS_EM_ANDAMENTO);
            return (
              <tr key={loja.id} className="hover:bg-slate-50">
                <Celula className="font-medium text-slate-900">{loja.nome}</Celula>
                <Celula direita className="text-slate-600">
                  {loja._count.clientes}
                </Celula>
                <Celula direita className="text-slate-600">
                  {loja._count.ordens}
                </Celula>
                <Celula direita>
                  {emAndamento > 0 ? (
                    <span className="rounded-full bg-marca-100 px-2 py-0.5 text-xs font-semibold text-marca-700">
                      {emAndamento}
                    </span>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </Celula>
                <Celula direita className="font-medium text-slate-900">
                  {moeda(loja.faturamentoTotal)}
                </Celula>
              </tr>
            );
          }}
        />
      </div>

      {/* Status consolidado */}
      {lojas.length > 0 && (
        <div className="card p-5">
          <h2 className="mb-4 font-display text-lg font-semibold text-slate-900">
            Ordens por status (todas as lojas)
          </h2>
          <div className="flex flex-wrap gap-2">
            {Object.entries(STATUS_CONFIG).map(([status, config]) => (
              <div key={status} className={`rounded-lg px-3 py-2 text-sm ring-1 ${config.classe}`}>
                <span className="font-semibold">
                  {lojas.reduce((soma, loja) => soma + (loja.porStatus?.[status] || 0), 0)}
                </span>{" "}
                {config.label}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function CardMetrica({ titulo, valor, destaque }) {
  return (
    <div className={`card p-5 ${destaque ? "ring-2 ring-marca-500" : ""}`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{titulo}</p>
      <p className="mt-2 font-display text-2xl font-bold text-slate-900">{valor}</p>
    </div>
  );
}
