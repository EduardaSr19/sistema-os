import { useState } from "react";
import { useRedefinirSenha, useSalvarUsuario } from "../../api/usuarios.js";
import { mensagemDeErro } from "../../lib/formatos.js";
import { Modal } from "../Modal.jsx";
import { useAviso } from "../ui/Avisos.jsx";
import { Botao } from "../ui/Botao.jsx";
import { FormularioUsuario } from "./FormularioUsuario.jsx";
import { JanelaSenhaTemporaria } from "./SenhaTemporaria.jsx";

// Ações de um usuário da equipe: editar, redefinir senha, desativar/reativar.
// ehVoce: o próprio admin só edita nome e e-mail (a senha ele troca em "Alterar senha").
export function AcoesDoUsuario({ usuario, ehVoce = false }) {
  const aviso = useAviso();
  const [editando, setEditando] = useState(false);
  const [gerada, setGerada] = useState(null);
  const redefinir = useRedefinirSenha();
  const salvar = useSalvarUsuario();
  const avisarErro = (padrao) => (erro) => aviso.erro(mensagemDeErro(erro, padrao));

  function redefinirSenha() {
    if (!confirm(`Gerar uma senha temporária para ${usuario.nome}? A senha atual deixa de valer.`)) {
      return;
    }
    redefinir.mutate(usuario.id, {
      onSuccess: ({ senhaTemporaria }) => setGerada({ nome: usuario.nome, senha: senhaTemporaria }),
      onError: avisarErro("Não foi possível redefinir a senha."),
    });
  }

  function alternarAtivo() {
    const desativar = usuario.ativo;
    if (
      desativar &&
      !confirm(`Desativar ${usuario.nome}? A pessoa sai do sistema na hora e não consegue entrar.`)
    ) {
      return;
    }
    salvar.mutate(
      { id: usuario.id, dados: { ativo: !desativar } },
      {
        onSuccess: () =>
          aviso.sucesso(`${usuario.nome} ${desativar ? "desativado" : "reativado"}.`),
        onError: avisarErro("Não foi possível alterar o usuário."),
      }
    );
  }

  return (
    <span className="inline-flex flex-wrap items-center justify-end gap-x-4 gap-y-1">
      <Botao variante="texto" onClick={() => setEditando(true)}>
        Editar
      </Botao>
      {!ehVoce && (
        <>
          {usuario.ativo && (
            <Botao variante="texto" disabled={redefinir.isPending} onClick={redefinirSenha}>
              Redefinir senha
            </Botao>
          )}
          <Botao
            variante={usuario.ativo ? "perigo" : "texto"}
            disabled={salvar.isPending}
            onClick={alternarAtivo}
          >
            {usuario.ativo ? "Desativar" : "Reativar"}
          </Botao>
        </>
      )}

      <Modal aberto={editando} titulo="Editar usuário" onFechar={() => setEditando(false)}>
        <FormularioUsuario
          key={usuario.id}
          usuario={usuario}
          ehVoce={ehVoce}
          onConcluir={() => setEditando(false)}
        />
      </Modal>
      <JanelaSenhaTemporaria
        gerada={gerada}
        titulo="Senha temporária gerada"
        onFechar={() => setGerada(null)}
      />
    </span>
  );
}

// Etiquetas de situação do usuário, ao lado do perfil.
export function SituacaoDoUsuario({ usuario }) {
  if (!usuario.ativo) {
    return (
      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500 ring-1 ring-slate-200">
        Desativado
      </span>
    );
  }
  if (usuario.trocarSenha) {
    return (
      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-700 ring-1 ring-amber-200">
        Senha temporária pendente
      </span>
    );
  }
  return null;
}
