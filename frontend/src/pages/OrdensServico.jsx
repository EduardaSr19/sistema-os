import { Link, useSearchParams } from "react-router-dom";
import { Wrench } from "lucide-react";
import { abrirComprovante, useOrdens } from "../api/ordens.js";
import { useListaPaginada } from "../hooks/useListaPaginada.js";
import { SITUACAO_CONFIG, STATUS_CONFIG, STATUS_LIST } from "../lib/status.js";
import { BotaoWhatsApp } from "../components/BotaoWhatsApp.jsx";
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

// O filtro fica na URL (/ordens?situacao=atrasadas ou ?status=EM_REPARO): os cards
// do painel levam direto para a lista filtrada, e o link pode ser compartilhado.
// Valores desconhecidos na URL são ignorados.
function useFiltroDaUrl() {
  const [parametros, setParametros] = useSearchParams();
  const status = parametros.get("status");
  const situacao = parametros.get("situacao");
  const filtro = {
    status: STATUS_CONFIG[status] ? status : undefined,
    situacao: SITUACAO_CONFIG[situacao] ? situacao : undefined,
  };
  // aplicar({ situacao }) troca a URL inteira: um filtro por vez, um substitui o outro.
  return { filtro, aplicar: setParametros };
}

function rotuloDoFiltro({ status, situacao }) {
  if (status) return STATUS_CONFIG[status].label;
  if (situacao) return SITUACAO_CONFIG[situacao].label;
  return null;
}

export function OrdensServico() {
  const aviso = useAviso();
  const { filtro, aplicar } = useFiltroDaUrl();
  const { consulta, itens, setPagina } = useListaPaginada(useOrdens, filtro);
  const rotulo = rotuloDoFiltro(filtro);

  function imprimir(id) {
    abrirComprovante(id).catch(() => aviso.erro("Não foi possível gerar o comprovante."));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold text-slate-900">Ordens de serviço</h1>
        <LinkNovaOrdem />
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar ordens">
        <Filtro ativo={!rotulo} onClick={() => aplicar({})}>
          Todas
        </Filtro>
        {Object.entries(SITUACAO_CONFIG).map(([situacao, config]) => (
          <Filtro
            key={situacao}
            ativo={filtro.situacao === situacao}
            onClick={() => aplicar({ situacao })}
          >
            {config.label}
          </Filtro>
        ))}
        <span className="mx-1 h-5 w-px bg-slate-200" aria-hidden="true" />
        {STATUS_LIST.map((status) => (
          <Filtro key={status} ativo={filtro.status === status} onClick={() => aplicar({ status })}>
            {STATUS_CONFIG[status].label}
          </Filtro>
        ))}
      </div>

      <Tabela
        colunas={COLUNAS}
        consulta={consulta}
        itens={itens}
        vazio={
          rotulo ? (
            <EstadoVazio
              icone={Wrench}
              titulo={`Nenhuma ordem em "${rotulo}"`}
              descricao="Nenhuma ordem se encaixa neste filtro agora."
              acao={
                <Botao variante="secundario" onClick={() => aplicar({})}>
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
            <Celula direita className="space-x-4 whitespace-nowrap">
              <BotaoWhatsApp ordem={ordem} variante="texto" />
              <Botao variante="neutro" onClick={() => imprimir(ordem.id)}>
                Comprovante
              </Botao>
              <Link
                to={`/ordens/${ordem.id}`}
                className="font-medium text-marca-600 hover:underline"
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

function Filtro({ ativo, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativo}
      className={`rounded-full px-3 py-1 text-sm ring-1 ${
        ativo ? "bg-slate-900 text-slate-50 ring-slate-900" : "bg-superficie text-slate-600 ring-slate-200"
      }`}
    >
      {children}
    </button>
  );
}
