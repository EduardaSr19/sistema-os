import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Search, SearchX, Users } from "lucide-react";
import { useClientes, useMoverClienteParaLixeira, useSalvarCliente } from "../api/clientes.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useAtraso } from "../hooks/useAtraso.js";
import { useListaPaginada } from "../hooks/useListaPaginada.js";
import { mensagemDeErro } from "../lib/formatos.js";
import { Modal } from "../components/Modal.jsx";
import { Paginacao } from "../components/Paginacao.jsx";
import { Alerta } from "../components/ui/Alerta.jsx";
import { useAviso } from "../components/ui/Avisos.jsx";
import { Botao } from "../components/ui/Botao.jsx";
import { Campo } from "../components/ui/Campo.jsx";
import { EstadoVazio } from "../components/ui/EstadoVazio.jsx";
import { Celula, Tabela } from "../components/ui/Tabela.jsx";

const COLUNAS = [
  { titulo: "Nome" },
  { titulo: "Telefone" },
  { titulo: "E-mail" },
  { titulo: "Ações", direita: true },
];

// Mesmas regras da API, para avisar antes de enviar.
const clienteSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome (mínimo de 2 caracteres)."),
  telefone: z.string().trim().min(8, "Informe um telefone válido."),
  email: z.string().trim().email("E-mail inválido.").or(z.literal("")),
  cpfCnpj: z.string().trim(),
  endereco: z.string().trim(),
  bairro: z.string().trim(),
  cep: z.string().trim(),
});

const VAZIO = { nome: "", telefone: "", email: "", cpfCnpj: "", endereco: "", bairro: "", cep: "" };

export function Clientes() {
  // Excluir é restrito ao admin da loja (a API também bloqueia o técnico).
  const { isAdminLoja } = useAuth();
  const aviso = useAviso();
  const [busca, setBusca] = useState("");
  const buscaAtrasada = useAtraso(busca);
  const { consulta, itens, setPagina } = useListaPaginada(useClientes, { busca: buscaAtrasada });
  const moverParaLixeira = useMoverClienteParaLixeira();
  // undefined = modal fechado; null = novo cliente; objeto = edição.
  const [emEdicao, setEmEdicao] = useState(undefined);

  function excluir(cliente) {
    if (!confirm(`Mover ${cliente.nome} para a lixeira? Dá para restaurar depois.`)) return;
    moverParaLixeira.mutate(cliente.id, {
      onSuccess: () => aviso.sucesso("Cliente movido para a lixeira."),
      onError: (erro) => aviso.erro(mensagemDeErro(erro, "Não foi possível excluir.")),
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold text-slate-900">Clientes</h1>
        <Botao onClick={() => setEmEdicao(null)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Novo cliente
        </Botao>
      </div>

      <div className="relative max-w-sm">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          className="input pl-9"
          aria-label="Buscar clientes"
          placeholder="Buscar por nome, telefone ou CPF…"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </div>

      <Tabela
        colunas={COLUNAS}
        consulta={consulta}
        itens={itens}
        vazio={
          buscaAtrasada ? (
            <EstadoVazio
              icone={SearchX}
              titulo="Nenhum cliente encontrado"
              descricao={`Nada corresponde a "${buscaAtrasada}". Confira a grafia ou busque pelo telefone.`}
              acao={
                <Botao variante="secundario" onClick={() => setBusca("")}>
                  Limpar busca
                </Botao>
              }
            />
          ) : (
            <EstadoVazio
              icone={Users}
              titulo="Nenhum cliente cadastrado"
              descricao="Cadastre os clientes para vinculá-los às ordens de serviço."
              acao={<Botao onClick={() => setEmEdicao(null)}>Cadastrar cliente</Botao>}
            />
          )
        }
        rodape={<Paginacao dados={consulta.data} onMudarPagina={setPagina} />}
        linha={(cliente) => (
          <tr key={cliente.id} className="hover:bg-slate-50">
            <Celula className="font-medium text-slate-900">{cliente.nome}</Celula>
            <Celula className="text-slate-600">{cliente.telefone}</Celula>
            <Celula className="text-slate-600">{cliente.email || "—"}</Celula>
            <Celula direita className="whitespace-nowrap">
              <Botao variante="texto" onClick={() => setEmEdicao(cliente)}>
                Editar
              </Botao>
              {isAdminLoja && (
                <Botao
                  variante="perigo"
                  className="ml-4"
                  disabled={moverParaLixeira.isPending}
                  onClick={() => excluir(cliente)}
                >
                  Excluir
                </Botao>
              )}
            </Celula>
          </tr>
        )}
      />

      <Modal
        aberto={emEdicao !== undefined}
        titulo={emEdicao ? "Editar cliente" : "Novo cliente"}
        onFechar={() => setEmEdicao(undefined)}
      >
        {/* A chave recria o formulário a cada abertura, com os valores certos. */}
        <FormularioCliente
          key={emEdicao?.id ?? "novo"}
          cliente={emEdicao}
          onConcluir={() => setEmEdicao(undefined)}
        />
      </Modal>
    </div>
  );
}

function FormularioCliente({ cliente, onConcluir }) {
  const aviso = useAviso();
  const salvar = useSalvarCliente();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(clienteSchema),
    defaultValues: cliente
      ? Object.fromEntries(Object.keys(VAZIO).map((campo) => [campo, cliente[campo] ?? ""]))
      : VAZIO,
  });

  function enviar(dados) {
    salvar.mutate(
      { id: cliente?.id, dados },
      {
        onSuccess: () => {
          aviso.sucesso(cliente ? "Cliente atualizado." : "Cliente cadastrado.");
          onConcluir();
        },
      }
    );
  }

  return (
    <form onSubmit={handleSubmit(enviar)} className="space-y-4" noValidate>
      <Alerta>{salvar.isError && mensagemDeErro(salvar.error, "Erro ao salvar cliente.")}</Alerta>
      <Campo label="Nome *" erro={errors.nome?.message}>
        <input className="input" {...register("nome")} />
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo label="Telefone *" erro={errors.telefone?.message}>
          <input className="input" type="tel" {...register("telefone")} />
        </Campo>
        <Campo label="CNPJ / CPF">
          <input className="input" {...register("cpfCnpj")} />
        </Campo>
      </div>
      <Campo label="E-mail" erro={errors.email?.message}>
        <input className="input" type="email" {...register("email")} />
      </Campo>
      <Campo label="Endereço">
        <input className="input" {...register("endereco")} />
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo label="Bairro / Distrito">
          <input className="input" {...register("bairro")} />
        </Campo>
        <Campo label="CEP">
          <input className="input" {...register("cep")} />
        </Campo>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Botao variante="secundario" onClick={onConcluir}>
          Cancelar
        </Botao>
        <Botao type="submit" carregando={salvar.isPending}>
          Salvar
        </Botao>
      </div>
    </form>
  );
}
