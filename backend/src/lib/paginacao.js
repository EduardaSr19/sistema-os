import { z } from "zod";

// Toda lista paginada usa ?pagina=1&porPagina=20 e responde no mesmo formato.
// O máximo impede que alguém peça a tabela inteira de uma vez.
const POR_PAGINA_PADRAO = 20;
const POR_PAGINA_MAXIMO = 100;

// Valores ausentes ou inválidos caem no padrão em vez de gerar erro.
const paginacaoSchema = z.object({
  pagina: z.coerce.number().int().min(1).catch(1),
  porPagina: z.coerce.number().int().min(1).max(POR_PAGINA_MAXIMO).catch(POR_PAGINA_PADRAO),
});

// Lê a página pedida na query e devolve também o skip/take para o Prisma.
export function lerPaginacao(query) {
  const { pagina, porPagina } = paginacaoSchema.parse(query);
  return { pagina, porPagina, skip: (pagina - 1) * porPagina, take: porPagina };
}

export function respostaPaginada(itens, total, { pagina, porPagina }) {
  return {
    itens,
    total,
    pagina,
    porPagina,
    totalPaginas: Math.max(1, Math.ceil(total / porPagina)),
  };
}
