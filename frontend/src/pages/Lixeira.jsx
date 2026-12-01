import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useOrdensNaLixeira, useRestaurarOrdem } from "../api/ordens.js";
import { useClientesNaLixeira, useRestaurarCliente } from "../api/clientes.js";
import { useListaPaginada } from "../hooks/useListaPaginada.js";
import { mensagemDeErro } from "../lib/formatos.js";
import { Paginacao } from "../components/Paginacao.jsx";
import { useAviso } from "../components/ui/Avisos.jsx";
import { Botao } from "../components/ui/Botao.jsx";
import { DataRelativa } from "../components/ui/DataRelativa.jsx";
import { EstadoVazio } from "../components/ui/EstadoVazio.jsx";
import { Celula, Tabela } from "../components/ui/Tabela.jsx";

const ABAS = [
  { id: "ordens", titulo: "Ordens de serviço" },
  { id: "clientes", titulo: "Clientes" },
];

// O que foi "excluído" fica aqui, com quem excluiu e quando, e pode ser restaurado.
// Nada é apagado de verdade: o histórico das OS continua guardado.
export function Lixeira() {
  const [aba, setAba] = useState("ordens");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-slate-900">Lixeira</h1>
        <p className="mt-1 text-sm text-slate-500">
          Itens excluídos ficam guardados aqui e podem ser restaurados.
        </p>
      </div>

      <div role="tablist" aria-label="Tipo de item" className="flex gap-2">
        {ABAS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={aba === item.id}
            onClick={() => setAba(item.id)}
            className={`rounded-full px-3 py-1 text-sm ring-1 ${
              aba === item.id
                ? "bg-slate-900 text-slate-50 ring-slate-900"
                : "bg-superficie text-slate-600 ring-slate-200"
            }`}
          >
            {item.titulo}
          </button>
        ))}
      </div>

      <div role="tabpanel">{aba === "ordens" ? <OrdensNaLixeira /> : <ClientesNaLixeira />}</div>
    </div>
  );
}

// Quando e por quem o item foi para a lixeira.
function Exclusao({ item }) {
  return (
    <>
      <DataRelativa valor={item.deletedAt} />
      <p className="text-xs text-slate-500">por {item.excluidoPor?.nome ?? "usuário removido"}</p>
    </>
  );
}

// Sem botão de ação: lixeira vazia não é problema a resolver.
function LixeiraVazia({ titulo }) {
  return (
    <EstadoVazio
      icone={Trash2}
      titulo={titulo}
      descricao="O que for excluído aparece aqui e pode ser restaurado."
    />
  );
}

// Restaura e avisa o resultado. A mensagem de erro da API explica o motivo
// (ex.: "O cliente X está na lixeira. Restaure o cliente primeiro.").
function useRestaurarComAviso(useRestaurar, mensagemDeSucesso) {
  const restaurar = useRestaurar();
  const aviso = useAviso();
  function executar(item) {
    restaurar.mutate(item.id, {
      onSuccess: () => aviso.sucesso(mensagemDeSucesso(item)),
      onError: (erro) => aviso.erro(mensagemDeErro(erro, "Não foi possível restaurar.")),
    });
  }
  return { executar, restaurando: restaurar.isPending };
}

const COLUNAS_ORDENS = [
  { titulo: "Nº" },
  { titulo: "Aparelho" },
  { titulo: "Cliente" },
  { titulo: "Excluída em" },
  { titulo: "Ações", direita: true },
];

function OrdensNaLixeira() {
  const { consulta, itens, setPagina } = useListaPaginada(useOrdensNaLixeira, {});
  const { executar, restaurando } = useRestaurarComAviso(
    useRestaurarOrdem,
    (ordem) => `OS #${ordem.numero} restaurada.`
  );

  return (
    <Tabela
      colunas={COLUNAS_ORDENS}
      consulta={consulta}
      itens={itens}
      vazio={<LixeiraVazia titulo="Nenhuma ordem na lixeira" />}
      rodape={<Paginacao dados={consulta.data} onMudarPagina={setPagina} />}
      linha={(ordem) => (
        <tr key={ordem.id} className="hover:bg-slate-50">
          <Celula className="font-mono text-slate-500">#{ordem.numero}</Celula>
          <Celula className="font-medium text-slate-900">
            {ordem.marca} {ordem.modelo}
          </Celula>
          <Celula className="text-slate-600">{ordem.cliente?.nome}</Celula>
          <Celula className="text-slate-600">
            <Exclusao item={ordem} />
          </Celula>
          <Celula direita>
            <Botao variante="texto" disabled={restaurando} onClick={() => executar(ordem)}>
              Restaurar
            </Botao>
          </Celula>
        </tr>
      )}
    />
  );
}

const COLUNAS_CLIENTES = [
  { titulo: "Nome" },
  { titulo: "Telefone" },
  { titulo: "Excluído em" },
  { titulo: "Ações", direita: true },
];

function ClientesNaLixeira() {
  const { consulta, itens, setPagina } = useListaPaginada(useClientesNaLixeira, {});
  const { executar, restaurando } = useRestaurarComAviso(
    useRestaurarCliente,
    (cliente) => `${cliente.nome} restaurado.`
  );

  return (
    <Tabela
      colunas={COLUNAS_CLIENTES}
      consulta={consulta}
      itens={itens}
      vazio={<LixeiraVazia titulo="Nenhum cliente na lixeira" />}
      rodape={<Paginacao dados={consulta.data} onMudarPagina={setPagina} />}
      linha={(cliente) => (
        <tr key={cliente.id} className="hover:bg-slate-50">
          <Celula className="font-medium text-slate-900">{cliente.nome}</Celula>
          <Celula className="text-slate-600">{cliente.telefone}</Celula>
          <Celula className="text-slate-600">
            <Exclusao item={cliente} />
          </Celula>
          <Celula direita>
            <Botao variante="texto" disabled={restaurando} onClick={() => executar(cliente)}>
              Restaurar
            </Botao>
          </Celula>
        </tr>
      )}
    />
  );
}
