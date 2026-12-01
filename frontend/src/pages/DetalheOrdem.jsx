import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import {
  abrirComprovante,
  useMoverOrdemParaLixeira,
  useOrdem,
  useSalvarOrdem,
} from "../api/ordens.js";
import { useConfiguracoes } from "../api/configuracoes.js";
import { useAuth } from "../context/AuthContext.jsx";
import { mensagemDeErro } from "../lib/formatos.js";
import { BotaoWhatsApp } from "../components/BotaoWhatsApp.jsx";
import { FormularioOrdem } from "../components/FormularioOrdem.jsx";
import { HistoricoStatus } from "../components/HistoricoStatus.jsx";
import { SeletorStatus } from "../components/SeletorStatus.jsx";
import { useAviso } from "../components/ui/Avisos.jsx";
import { Botao } from "../components/ui/Botao.jsx";
import { EstadoDaConsulta } from "../components/ui/EstadoDaConsulta.jsx";

// Página de uma OS: /ordens/nova (criação) ou /ordens/:id (edição).
// Por ter URL própria, o link pode ser compartilhado e aberto direto.
export function DetalheOrdem() {
  const { id } = useParams();
  const navigate = useNavigate();
  const aviso = useAviso();
  // Mover para a lixeira é restrito ao admin da loja (a API também bloqueia o técnico).
  const { isAdminLoja } = useAuth();
  const consulta = useOrdem(id);
  // OS nova começa com os padrões da loja (termo, observações, garantia).
  const padroes = useConfiguracoes({ habilitado: !id });
  const salvar = useSalvarOrdem();
  const moverParaLixeira = useMoverOrdemParaLixeira();
  const ordem = consulta.data;
  // O formulário só monta com os dados prontos: os valores iniciais são lidos uma vez.
  const consultaDoFormulario = id ? consulta : padroes;

  function onSalvar(dados) {
    salvar.mutate(
      { id, dados },
      {
        onSuccess: (salva) => {
          if (id) {
            aviso.sucesso("Ordem atualizada.");
            return;
          }
          aviso.sucesso(`Ordem #${salva.numero} criada.`);
          navigate(`/ordens/${salva.id}`, { replace: true });
        },
      }
    );
  }

  function imprimir() {
    abrirComprovante(id).catch(() => aviso.erro("Não foi possível gerar o comprovante."));
  }

  function excluir() {
    if (!confirm(`Mover a OS #${ordem.numero} para a lixeira? Dá para restaurar depois.`)) return;
    moverParaLixeira.mutate(id, {
      onSuccess: () => {
        aviso.sucesso(`OS #${ordem.numero} movida para a lixeira.`);
        navigate("/ordens", { replace: true });
      },
      onError: (erro) => aviso.erro(mensagemDeErro(erro, "Não foi possível excluir a OS.")),
    });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          to="/ordens"
          className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Ordens de serviço
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-semibold text-slate-900">
            {id ? `Ordem #${ordem?.numero ?? "…"}` : "Nova ordem de serviço"}
          </h1>
          {ordem && (
            <div className="flex items-center gap-3">
              <SeletorStatus ordem={ordem} className="py-2 text-sm" />
              <BotaoWhatsApp ordem={ordem} />
              <Botao variante="secundario" onClick={imprimir}>
                Comprovante
              </Botao>
              {isAdminLoja && (
                <Botao
                  variante="perigo"
                  carregando={moverParaLixeira.isPending}
                  textoCarregando="Excluindo…"
                  onClick={excluir}
                >
                  Excluir
                </Botao>
              )}
            </div>
          )}
        </div>
      </div>

      {!consultaDoFormulario.data ? (
        <div className="card">
          <EstadoDaConsulta consulta={consultaDoFormulario} />
        </div>
      ) : (
        // A chave é o id: trocar o status no topo atualiza a OS, mas não apaga
        // o que já foi digitado no formulário.
        <FormularioOrdem
          key={id ?? "nova"}
          ordem={ordem}
          padroes={padroes.data}
          onSalvar={onSalvar}
          salvando={salvar.isPending}
          erroAoSalvar={salvar.isError && mensagemDeErro(salvar.error, "Erro ao salvar a ordem.")}
        />
      )}

      {ordem && <HistoricoStatus ordemId={ordem.id} />}
    </div>
  );
}
