import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Modal } from "../Modal.jsx";
import { useAviso } from "../ui/Avisos.jsx";
import { Botao } from "../ui/Botao.jsx";

// Janela com a senha temporária recém-gerada (ao criar o usuário ou redefinir a senha).
// Ela aparece uma única vez: o sistema guarda só o hash.
// gerada: { nome, senha } ou null (fechada).
export function JanelaSenhaTemporaria({ gerada, titulo, onFechar }) {
  return (
    <Modal aberto={Boolean(gerada)} titulo={titulo} onFechar={onFechar}>
      {gerada && <SenhaGerada {...gerada} onConcluir={onFechar} />}
    </Modal>
  );
}

function SenhaGerada({ nome, senha, onConcluir }) {
  const aviso = useAviso();
  const [copiada, setCopiada] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(senha);
      setCopiada(true);
    } catch {
      // Navegador sem permissão para a área de transferência.
      aviso.erro("Não foi possível copiar. Selecione a senha e copie manualmente.");
    }
  }

  return (
    <div className="space-y-4 text-sm text-slate-600">
      <p>
        Passe esta senha para <strong className="text-slate-900">{nome}</strong>. Ao entrar com ela,
        o sistema pede para criar uma senha nova.
      </p>
      <div className="flex items-center gap-2 rounded-lg bg-slate-100 p-3">
        <code className="flex-1 select-all font-mono text-lg tracking-wider text-slate-900">
          {senha}
        </code>
        <Botao variante="secundario" className="px-3 py-1" onClick={copiar}>
          {copiada ? (
            <Check className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Copy className="h-4 w-4" aria-hidden="true" />
          )}
          {copiada ? "Copiada" : "Copiar"}
        </Botao>
      </div>
      <p className="text-xs text-slate-500">
        Ela não aparece de novo depois que esta janela for fechada.
      </p>
      <div className="flex justify-end">
        <Botao onClick={onConcluir}>Pronto</Botao>
      </div>
    </div>
  );
}
