import { useState } from "react";
import { Plus } from "lucide-react";
import { Modal } from "../Modal.jsx";
import { Botao } from "../ui/Botao.jsx";
import { FormularioUsuario } from "./FormularioUsuario.jsx";
import { JanelaSenhaTemporaria } from "./SenhaTemporaria.jsx";

// "Novo usuário": formulário e, ao criar, a senha temporária para passar à pessoa.
// lojaId: só o SUPERADMIN informa (o admin da loja cria na própria).
export function BotaoNovoUsuario({ lojaId, className = "" }) {
  const [aberto, setAberto] = useState(false);
  const [gerada, setGerada] = useState(null);

  function aoCriar({ usuario, senhaTemporaria }) {
    setAberto(false);
    setGerada({ nome: usuario.nome, senha: senhaTemporaria });
  }

  return (
    <>
      <Botao className={className} onClick={() => setAberto(true)}>
        <Plus className="h-4 w-4" aria-hidden="true" />
        Novo usuário
      </Botao>
      <Modal aberto={aberto} titulo="Novo usuário" onFechar={() => setAberto(false)}>
        <FormularioUsuario
          lojaId={lojaId}
          onCriado={aoCriar}
          onConcluir={() => setAberto(false)}
        />
      </Modal>
      <JanelaSenhaTemporaria
        gerada={gerada}
        titulo="Usuário criado"
        onFechar={() => setGerada(null)}
      />
    </>
  );
}
