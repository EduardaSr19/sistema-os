import { useEffect, useState } from "react";

// Devolve o valor só depois que ele para de mudar por `ms` milissegundos.
// Usado nas buscas, para não consultar a API a cada tecla.
export function useAtraso(valor, ms = 250) {
  const [atrasado, setAtrasado] = useState(valor);

  useEffect(() => {
    const espera = setTimeout(() => setAtrasado(valor), ms);
    return () => clearTimeout(espera);
  }, [valor, ms]);

  return atrasado;
}
