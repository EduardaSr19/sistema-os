import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CircleAlert, CircleCheck, X } from "lucide-react";

// Avisos rápidos (toast) no canto da tela: "OS salva", "Erro ao excluir"...
// Uso: const aviso = useAviso(); aviso.sucesso("Salvo."); aviso.erro("Falhou.");
const DURACAO_MS = 4000;

const TIPOS = {
  sucesso: { classe: "bg-emerald-600 text-white", icone: CircleCheck },
  erro: { classe: "bg-rose-600 text-white", icone: CircleAlert },
};

const AvisosContext = createContext(null);

export function AvisosProvider({ children }) {
  const [avisos, setAvisos] = useState([]);
  const proximoId = useRef(0);

  const fechar = useCallback((id) => {
    setAvisos((lista) => lista.filter((aviso) => aviso.id !== id));
  }, []);

  const mostrar = useCallback(
    (tipo, mensagem) => {
      const id = ++proximoId.current;
      setAvisos((lista) => [...lista, { id, tipo, mensagem }]);
      setTimeout(() => fechar(id), DURACAO_MS);
    },
    [fechar]
  );

  const api = useMemo(
    () => ({
      sucesso: (mensagem) => mostrar("sucesso", mensagem),
      erro: (mensagem) => mostrar("erro", mensagem),
    }),
    [mostrar]
  );

  return (
    <AvisosContext.Provider value={api}>
      {children}
      {createPortal(
        <div
          aria-live="polite"
          className="fixed inset-x-4 bottom-4 z-[60] flex flex-col items-end gap-2 sm:left-auto sm:right-6"
        >
          {avisos.map((aviso) => (
            <Aviso key={aviso.id} aviso={aviso} onFechar={() => fechar(aviso.id)} />
          ))}
        </div>,
        document.body
      )}
    </AvisosContext.Provider>
  );
}

function Aviso({ aviso, onFechar }) {
  const { classe, icone: Icone } = TIPOS[aviso.tipo];
  return (
    <div
      role={aviso.tipo === "erro" ? "alert" : "status"}
      className={`flex w-full max-w-sm items-start gap-3 rounded-lg px-4 py-3 text-sm shadow-lg ${classe}`}
    >
      <Icone className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span className="flex-1">{aviso.mensagem}</span>
      <button
        type="button"
        onClick={onFechar}
        aria-label="Fechar aviso"
        className="opacity-80 hover:opacity-100"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

export function useAviso() {
  const contexto = useContext(AvisosContext);
  if (!contexto) throw new Error("useAviso deve ser usado dentro de <AvisosProvider>.");
  return contexto;
}
