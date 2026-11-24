import { useEffect, useState } from "react";

// Junta uma consulta paginada (ex.: useOrdens) com o controle da página atual.
// - Trocar um filtro volta para a página 1 na mesma renderização, sem buscar
//   antes a página antiga com o filtro novo.
// - Se a página deixar de existir (ex.: o último item dela foi excluído),
//   vai para a última que existe.
export function useListaPaginada(useConsulta, filtros) {
  const chaveDosFiltros = JSON.stringify(filtros);
  const [estado, setEstado] = useState({ chaveDosFiltros, pagina: 1 });
  const pagina = estado.chaveDosFiltros === chaveDosFiltros ? estado.pagina : 1;

  const consulta = useConsulta({ ...filtros, pagina });
  const totalPaginas = consulta.data?.totalPaginas;

  function setPagina(novaPagina) {
    setEstado({ chaveDosFiltros, pagina: novaPagina });
  }

  useEffect(() => {
    if (totalPaginas && pagina > totalPaginas) {
      setEstado({ chaveDosFiltros, pagina: totalPaginas });
    }
  }, [totalPaginas, pagina, chaveDosFiltros]);

  return { consulta, itens: consulta.data?.itens ?? [], setPagina };
}
