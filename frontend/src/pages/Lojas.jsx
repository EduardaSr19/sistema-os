import { Fragment, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ChevronDown, Plus, Store } from "lucide-react";
import { useBuscarLoja, useCriarUsuario, useLoja, useLojas, useSalvarLoja } from "../api/lojas.js";
import { mensagemDeErro } from "../lib/formatos.js";
import { Modal } from "../components/Modal.jsx";
import { Alerta } from "../components/ui/Alerta.jsx";
import { useAviso } from "../components/ui/Avisos.jsx";
import { Botao } from "../components/ui/Botao.jsx";
import { Campo } from "../components/ui/Campo.jsx";
import { EstadoDaConsulta } from "../components/ui/EstadoDaConsulta.jsx";
import { EstadoVazio } from "../components/ui/EstadoVazio.jsx";
import { Celula, Tabela } from "../components/ui/Tabela.jsx";

const COLUNAS = [
  { titulo: "Nome" },
  { titulo: "Ordens", direita: true },
  { titulo: "Clientes", direita: true },
  { titulo: "Status", direita: true },
  { titulo: "Ações", direita: true },
];

const LOJA_VAZIA = { nome: "", telefone: "", endereco: "", documento: "", responsavel: "", logo: "" };
const USUARIO_VAZIO = { nome: "", email: "", senha: "", role: "ADMIN_LOJA" };

// Mesmas regras da API, para avisar antes de enviar.
const lojaSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome da loja."),
  telefone: z.string().trim(),
  endereco: z.string().trim(),
  documento: z.string().trim(),
  responsavel: z.string().trim(),
  logo: z.string(),
});

const usuarioSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome."),
  email: z.string().trim().email("E-mail inválido."),
  senha: z.string().min(6, "A senha precisa ter pelo menos 6 caracteres."),
  role: z.enum(["ADMIN_LOJA", "TECNICO"]),
});

// Redimensiona a imagem para no máximo 200x200 e converte para base64 (PNG).
function lerLogoComoBase64(arquivo) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    leitor.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Arquivo de imagem inválido."));
      img.onload = () => {
        const tamanho = 200;
        const escala = Math.min(1, tamanho / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * escala);
        canvas.height = Math.round(img.height * escala);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/png"));
      };
      img.src = leitor.result;
    };
    leitor.readAsDataURL(arquivo);
  });
}

export function Lojas() {
  const aviso = useAviso();
  const consulta = useLojas();
  const buscarLoja = useBuscarLoja();
  const salvarLoja = useSalvarLoja();
  const [expandida, setExpandida] = useState(null);
  // undefined = modal fechado; null = nova loja; objeto = edição.
  const [lojaEmEdicao, setLojaEmEdicao] = useState(undefined);
  const [lojaDoNovoUsuario, setLojaDoNovoUsuario] = useState(null);

  // A lista não traz o logo nem os dados de cadastro: busca a loja completa.
  async function abrirEdicao(id) {
    try {
      setLojaEmEdicao(await buscarLoja(id));
    } catch (erro) {
      aviso.erro(mensagemDeErro(erro, "Não foi possível carregar a loja."));
    }
  }

  function alternarAtiva(loja) {
    // Desativar encerra na hora a sessão de todos os usuários da loja.
    if (loja.ativa && !confirm(`Desativar ${loja.nome}? Os usuários dela perdem o acesso.`)) return;
    salvarLoja.mutate(
      { id: loja.id, dados: { ativa: !loja.ativa } },
      {
        onSuccess: () => aviso.sucesso(loja.ativa ? "Loja desativada." : "Loja ativada."),
        onError: (erro) => aviso.erro(mensagemDeErro(erro, "Não foi possível alterar a loja.")),
      }
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold text-slate-900">Lojas</h1>
        <Botao onClick={() => setLojaEmEdicao(null)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nova loja
        </Botao>
      </div>

      <Tabela
        colunas={COLUNAS}
        consulta={consulta}
        itens={consulta.data ?? []}
        vazio={
          <EstadoVazio
            icone={Store}
            titulo="Nenhuma loja cadastrada"
            descricao="Cadastre a primeira loja e o administrador dela para começar."
            acao={<Botao onClick={() => setLojaEmEdicao(null)}>Cadastrar loja</Botao>}
          />
        }
        linha={(loja) => (
          <Fragment key={loja.id}>
            <tr className="hover:bg-slate-50">
              <Celula className="font-medium text-slate-900">
                <button
                  type="button"
                  aria-expanded={expandida === loja.id}
                  onClick={() => setExpandida(expandida === loja.id ? null : loja.id)}
                  className="flex items-center gap-1 text-left hover:text-marca-600"
                >
                  {loja.nome}
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${expandida === loja.id ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </button>
              </Celula>
              <Celula direita className="text-slate-600">
                {loja._count.ordens}
              </Celula>
              <Celula direita className="text-slate-600">
                {loja._count.clientes}
              </Celula>
              <Celula direita>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${loja.ativa ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-rose-50 text-rose-700 ring-rose-200"}`}
                >
                  {loja.ativa ? "Ativa" : "Inativa"}
                </span>
              </Celula>
              <Celula direita className="space-x-3 whitespace-nowrap">
                <Botao variante="texto" onClick={() => abrirEdicao(loja.id)}>
                  Editar
                </Botao>
                <Botao
                  variante={loja.ativa ? "perigo" : "texto"}
                  disabled={salvarLoja.isPending}
                  onClick={() => alternarAtiva(loja)}
                >
                  {loja.ativa ? "Desativar" : "Ativar"}
                </Botao>
              </Celula>
            </tr>
            {expandida === loja.id && (
              <tr className="bg-slate-50">
                <Celula colSpan={COLUNAS.length} className="py-4">
                  <UsuariosDaLoja
                    lojaId={loja.id}
                    onAdicionar={() => setLojaDoNovoUsuario(loja.id)}
                  />
                </Celula>
              </tr>
            )}
          </Fragment>
        )}
      />

      <Modal
        aberto={lojaEmEdicao !== undefined}
        titulo={lojaEmEdicao ? "Editar loja" : "Nova loja"}
        onFechar={() => setLojaEmEdicao(undefined)}
      >
        <FormularioLoja
          key={lojaEmEdicao?.id ?? "nova"}
          loja={lojaEmEdicao}
          onConcluir={() => setLojaEmEdicao(undefined)}
        />
      </Modal>

      <Modal
        aberto={Boolean(lojaDoNovoUsuario)}
        titulo="Adicionar usuário à loja"
        onFechar={() => setLojaDoNovoUsuario(null)}
      >
        <FormularioUsuario
          lojaId={lojaDoNovoUsuario}
          onConcluir={() => setLojaDoNovoUsuario(null)}
        />
      </Modal>
    </div>
  );
}

function UsuariosDaLoja({ lojaId, onAdicionar }) {
  const consulta = useLoja(lojaId);
  const usuarios = consulta.data?.users ?? [];

  return (
    <>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Usuários</p>
        <Botao variante="secundario" className="px-3 py-1 text-xs" onClick={onAdicionar}>
          + Adicionar usuário
        </Botao>
      </div>
      <EstadoDaConsulta consulta={consulta} className="py-2" />
      {consulta.isSuccess && usuarios.length === 0 && (
        <p className="text-sm text-slate-400">Nenhum usuário ainda.</p>
      )}
      <div className="flex flex-col gap-1">
        {usuarios.map((usuario) => (
          <div key={usuario.id} className="flex flex-wrap items-center gap-3 text-sm">
            <span className="font-medium text-slate-800">{usuario.nome}</span>
            <span className="text-slate-500">{usuario.email}</span>
            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs text-slate-600">
              {usuario.role}
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

function FormularioLoja({ loja, onConcluir }) {
  const aviso = useAviso();
  const salvar = useSalvarLoja();
  const [erroDoLogo, setErroDoLogo] = useState("");
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(lojaSchema),
    defaultValues: loja
      ? Object.fromEntries(Object.keys(LOJA_VAZIA).map((campo) => [campo, loja[campo] ?? ""]))
      : LOJA_VAZIA,
  });
  const logo = watch("logo");

  async function selecionarLogo(e) {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;
    setErroDoLogo("");
    try {
      setValue("logo", await lerLogoComoBase64(arquivo), { shouldDirty: true });
    } catch (erro) {
      setErroDoLogo(erro.message);
    }
  }

  function enviar(dados) {
    salvar.mutate(
      { id: loja?.id, dados },
      {
        onSuccess: () => {
          aviso.sucesso(loja ? "Loja atualizada." : "Loja criada.");
          onConcluir();
        },
      }
    );
  }

  return (
    <form onSubmit={handleSubmit(enviar)} className="space-y-4" noValidate>
      <Alerta>{salvar.isError && mensagemDeErro(salvar.error, "Erro ao salvar a loja.")}</Alerta>
      <Campo label="Nome da loja *" erro={errors.nome?.message}>
        <input className="input" {...register("nome")} />
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo label="Telefone">
          <input className="input" type="tel" {...register("telefone")} />
        </Campo>
        <Campo label="CNPJ">
          <input className="input" {...register("documento")} />
        </Campo>
      </div>
      <Campo label="Endereço">
        <input className="input" {...register("endereco")} />
      </Campo>
      <Campo label="Responsável técnico">
        <input className="input" {...register("responsavel")} />
      </Campo>
      <Campo label="Logo" erro={erroDoLogo}>
        {(props) => (
          <div>
            <div className="flex items-center gap-3">
              {logo && (
                <img
                  src={logo}
                  alt="Logo da loja"
                  className="h-12 w-12 rounded-lg object-contain ring-1 ring-slate-200"
                />
              )}
              <input
                {...props}
                type="file"
                accept="image/png,image/jpeg"
                className="input"
                onChange={selecionarLogo}
              />
              {logo && (
                <button
                  type="button"
                  className="text-xs text-rose-600 hover:underline"
                  onClick={() => setValue("logo", "", { shouldDirty: true })}
                >
                  Remover
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-400">Aparece no cabeçalho da ordem de serviço.</p>
          </div>
        )}
      </Campo>
      <div className="sticky bottom-0 -mx-6 -mb-5 flex justify-end gap-2 border-t border-slate-200 bg-white px-6 py-3">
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

function FormularioUsuario({ lojaId, onConcluir }) {
  const aviso = useAviso();
  const criar = useCriarUsuario();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(usuarioSchema), defaultValues: USUARIO_VAZIO });

  function enviar(dados) {
    criar.mutate(
      { lojaId, dados },
      {
        onSuccess: () => {
          aviso.sucesso("Usuário criado.");
          onConcluir();
        },
      }
    );
  }

  return (
    <form onSubmit={handleSubmit(enviar)} className="space-y-4" noValidate>
      <Alerta>{criar.isError && mensagemDeErro(criar.error, "Erro ao criar usuário.")}</Alerta>
      <Campo label="Nome *" erro={errors.nome?.message}>
        <input className="input" {...register("nome")} />
      </Campo>
      <Campo label="E-mail *" erro={errors.email?.message}>
        <input type="email" className="input" autoComplete="off" {...register("email")} />
      </Campo>
      <Campo label="Senha *" erro={errors.senha?.message}>
        <input
          type="password"
          className="input"
          autoComplete="new-password"
          {...register("senha")}
        />
      </Campo>
      <Campo label="Perfil">
        <select className="input" {...register("role")}>
          <option value="ADMIN_LOJA">Admin da loja</option>
          <option value="TECNICO">Técnico</option>
        </select>
      </Campo>
      <div className="sticky bottom-0 -mx-6 -mb-5 flex justify-end gap-2 border-t border-slate-200 bg-white px-6 py-3">
        <Botao variante="secundario" onClick={onConcluir}>
          Cancelar
        </Botao>
        <Botao type="submit" carregando={criar.isPending}>
          Criar usuário
        </Botao>
      </div>
    </form>
  );
}
