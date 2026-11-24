import { EstadoDaConsulta } from "./EstadoDaConsulta.jsx";

// Tabela padrão das listas: cabeçalho, estados de carregando/erro/vazio e rodapé.
// colunas: [{ titulo, direita? }]. Cada linha é desenhada por `linha(item)`.
// `vazio` é o que aparece sem itens (normalmente um <EstadoVazio> com ação).
export function Tabela({ colunas, consulta, itens, linha, vazio, rodape }) {
  const semDados = consulta.isPending || consulta.isError;

  return (
    <div className="card overflow-x-auto">
      {semDados ? (
        <EstadoDaConsulta consulta={consulta} />
      ) : itens.length === 0 ? (
        vazio
      ) : (
        // Esmaece enquanto busca a próxima página (os dados anteriores ficam na tela).
        <table className={`w-full text-sm transition-opacity ${consulta.isPlaceholderData ? "opacity-60" : ""}`}>
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              {colunas.map((coluna) => (
                <th key={coluna.titulo} className={`px-5 py-3 ${coluna.direita ? "text-right" : ""}`}>
                  {coluna.titulo}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">{itens.map(linha)}</tbody>
        </table>
      )}
      {rodape}
    </div>
  );
}

export function Celula({ direita = false, className = "", children, ...props }) {
  return (
    <td className={`px-5 py-3 ${direita ? "text-right" : ""} ${className}`} {...props}>
      {children}
    </td>
  );
}
