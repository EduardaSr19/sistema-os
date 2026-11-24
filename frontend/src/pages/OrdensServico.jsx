import { useState } from "react";
import { Link } from "react-router-dom";
import { Wrench } from "lucide-react";
import { abrirComprovante, useOrdens } from "../api/ordens.js";
import { useListaPaginada } from "../hooks/useListaPaginada.js";
import { STATUS_CONFIG, STATUS_LIST } from "../lib/status.js";
import { LinkNovaOrdem } from "../components/LinkNovaOrdem.jsx";
import { Paginacao } from "../components/Paginacao.jsx";
import { SeletorStatus } from "../components/SeletorStatus.jsx";
import { useAviso } from "../components/ui/Avisos.jsx";
import { Botao } from "../components/ui/Botao.jsx";
import { DataRelativa } from "../components/ui/DataRelativa.jsx";
import { EstadoVazio } from "../components/ui/EstadoVazio.jsx";
import { Celula, Tabela } from "../components/ui/Tabela.jsx";

const COLUNAS = [
  { titulo: "Nº" },
  { titulo: "Aparelho" },
  { titulo: "Cliente" },
  { titulo: "Entrada" },
  { titulo: "Status" },
  { titulo: "Ações", direita: true },
];

export function OrdensServico() {
  const aviso = useAviso();
  const [filtroStatus, setFiltroStatus] = useState("");
  const { consulta, itens, setPagina } = useListaPaginada(useOrdens, {
    status: filtroStatus || undefined,
  });

  function imprimir(id) {
    abrirComprovante(id).catch(() => aviso.erro("Não foi possível gerar o comprovante."));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold text-slate-900">Ordens de serviço</h1>
        <LinkNovaOrdem />
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por status">
        <FiltroStatus ativo={filtroStatus === ""} onClick={() => setFiltroStatus("")}>
          Todas
        </FiltroStatus>
        {STATUS_LIST.map((status) => (
          <FiltroStatus
            key={status}
            ativo={filtroStatus === status}
            onClick={() => setFiltroStatus(status)}
          >
            {STATUS_CONFIG[status].label}
          </FiltroStatus>
        ))}
      </div>

      <Tabela
        colunas={COLUNAS}
        consulta={consulta}
        itens={itens}
        vazio={
          filtroStatus ? (
            <EstadoVazio
              icone={Wrench}
              titulo={`Nenhuma ordem "${STATUS_CONFIG[filtroStatus].label}"`}
              descricao="Nenhuma ordem está com este status agora."
              acao={
                <Botao variante="secundario" onClick={() => setFiltroStatus("")}>
                  Ver todas as ordens
                </Botao>
              }
            />
          ) : (
            <EstadoVazio
              icone={Wrench}
              titulo="Nenhuma ordem de serviço ainda"
              descricao="Registre o primeiro aparelho que chegou na bancada."
              acao={<LinkNovaOrdem />}
            />
          )
        }
        rodape={<Paginacao dados={consulta.data} onMudarPagina={setPagina} />}
        linha={(ordem) => (
          <tr key={ordem.id} className="hover:bg-slate-50">
            <Celula className="font-mono text-slate-500">#{ordem.numero}</Celula>
            <Celula className="font-medium text-slate-900">
              <Link to={`/ordens/${ordem.id}`} className="hover:text-marca-600">
                {ordem.marca} {ordem.modelo}
              </Link>
              <p className="text-xs font-normal text-slate-500">{ordem.defeitoRelatado}</p>
            </Celula>
            <Celula className="text-slate-600">{ordem.cliente?.nome}</Celula>
            <Celula className="whitespace-nowrap text-slate-600">
              <DataRelativa valor={ordem.dataEntrada} />
            </Celula>
            <Celula>
              <SeletorStatus ordem={ordem} />
            </Celula>
            <Celula direita className="whitespace-nowrap">
              <Botao variante="neutro" onClick={() => imprimir(ordem.id)}>
                Comprovante
              </Botao>
              <Link
                to={`/ordens/${ordem.id}`}
                className="ml-4 font-medium text-marca-600 hover:underline"
              >
                Detalhes
              </Link>
            </Celula>
          </tr>
        )}
      />
    </div>
  );
}

function FiltroStatus({ ativo, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativo}
      className={`rounded-full px-3 py-1 text-sm ring-1 ${
        ativo ? "bg-tinta-900 text-white ring-tinta-900" : "bg-white text-slate-600 ring-slate-200"
      }`}
    >
      {children}
    </button>
  );
}
