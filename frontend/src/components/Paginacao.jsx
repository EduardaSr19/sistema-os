import { ChevronLeft, ChevronRight } from "lucide-react";
import { Botao } from "./ui/Botao.jsx";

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
        <Botao
          variante="secundario"
          className="px-3 py-1"
          disabled={pagina <= 1}
          onClick={() => onMudarPagina(pagina - 1)}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Anterior
        </Botao>
        <Botao
          variante="secundario"
          className="px-3 py-1"
          disabled={pagina >= totalPaginas}
          onClick={() => onMudarPagina(pagina + 1)}
        >
          Próxima
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Botao>
      </div>
    </div>
  );
}
