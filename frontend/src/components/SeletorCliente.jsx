import { useState } from "react";
import { useClientes } from "../api/clientes.js";
import { useAtraso } from "../hooks/useAtraso.js";

const MAX_RESULTADOS = 8;

// Escolha do cliente da OS por busca. A lista de clientes é paginada,
// então um <select> com todos eles não funcionaria em lojas grandes.
// `id` vem do <Campo> e liga o rótulo ao campo de busca.
export function SeletorCliente({ id, cliente, onSelecionar }) {
  const [busca, setBusca] = useState("");
  const buscaAtrasada = useAtraso(busca);
  const consulta = useClientes({ busca: buscaAtrasada, porPagina: MAX_RESULTADOS });
  const resultados = consulta.data?.itens ?? [];

  if (cliente) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-300 bg-superficie px-3 py-2 text-sm">
        <span className="text-slate-800">
          {cliente.nome} — {cliente.telefone}
        </span>
        <button
          type="button"
          className="text-xs font-medium text-marca-600 hover:underline"
          onClick={() => onSelecionar(null)}
        >
          Trocar
        </button>
      </div>
    );
  }

  return (
    <div>
      <input
        id={id}
        className="input"
        placeholder="Buscar por nome, telefone ou CPF…"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
      />
      <ul className="mt-1 max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
        {consulta.isPending ? (
          <li className="px-3 py-2 text-sm text-slate-400">Buscando…</li>
        ) : consulta.isError ? (
          <li className="px-3 py-2 text-sm text-rose-600">Não foi possível buscar os clientes.</li>
        ) : resultados.length === 0 ? (
          <li className="px-3 py-2 text-sm text-slate-400">Nenhum cliente encontrado.</li>
        ) : (
          resultados.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50"
                onClick={() => onSelecionar(c)}
              >
                {c.nome} — {c.telefone}
              </button>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
