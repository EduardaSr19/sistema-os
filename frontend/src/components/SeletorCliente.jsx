import { useEffect, useState } from "react";
import { api } from "../api/axios.js";

const MAX_RESULTADOS = 8;

// Escolha do cliente da OS por busca. A lista de clientes é paginada,
// então um <select> com todos eles não funcionaria em lojas grandes.
export function SeletorCliente({ cliente, onSelecionar }) {
  const [busca, setBusca] = useState("");
  const [resultados, setResultados] = useState([]);

  useEffect(() => {
    if (cliente) return;
    // Ignora respostas de buscas antigas que cheguem depois da atual.
    let cancelada = false;
    const espera = setTimeout(() => {
      api
        .get("/clientes", { params: { busca, porPagina: MAX_RESULTADOS } })
        .then(({ data }) => !cancelada && setResultados(data.itens))
        .catch(() => !cancelada && setResultados([]));
    }, 250);
    return () => {
      cancelada = true;
      clearTimeout(espera);
    };
  }, [busca, cliente]);

  if (cliente) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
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
        className="input"
        placeholder="Buscar por nome, telefone ou CPF…"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
      />
      <ul className="mt-1 max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
        {resultados.length === 0 ? (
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
