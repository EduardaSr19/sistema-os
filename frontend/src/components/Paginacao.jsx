// Rodapé das listas paginadas. Recebe a resposta da API ({ pagina, totalPaginas, total }).
export function Paginacao({ dados, onMudarPagina }) {
  if (!dados || dados.totalPaginas <= 1) return null;
  const { pagina, totalPaginas, total } = dados;

  return (
    <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-5 py-3 text-sm text-slate-600">
      <span>
        Página {pagina} de {totalPaginas} · {total} no total
      </span>
      <div className="flex gap-2">
        <button
          className="btn-ghost px-3 py-1"
          disabled={pagina <= 1}
          onClick={() => onMudarPagina(pagina - 1)}
        >
          Anterior
        </button>
        <button
          className="btn-ghost px-3 py-1"
          disabled={pagina >= totalPaginas}
          onClick={() => onMudarPagina(pagina + 1)}
        >
          Próxima
        </button>
      </div>
    </div>
  );
}
