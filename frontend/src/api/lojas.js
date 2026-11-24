import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./axios.js";

// Telas do SUPERADMIN.
export const chavesLojas = {
  todas: ["lojas"],
  lista: ["lojas", "lista"],
  detalhe: (id) => ["lojas", "detalhe", id],
  resumoGeral: ["lojas", "resumo-geral"],
};

export function useLojas() {
  return useQuery({
    queryKey: chavesLojas.lista,
    queryFn: () => api.get("/lojas").then((r) => r.data),
  });
}

export function useLoja(id) {
  return useQuery({
    queryKey: chavesLojas.detalhe(id),
    queryFn: () => api.get(`/lojas/${id}`).then((r) => r.data),
    enabled: Boolean(id),
  });
}

// Busca a loja completa sob demanda (ex.: ao abrir a edição), usando o cache se houver.
export function useBuscarLoja() {
  const queryClient = useQueryClient();
  return (id) =>
    queryClient.fetchQuery({
      queryKey: chavesLojas.detalhe(id),
      queryFn: () => api.get(`/lojas/${id}`).then((r) => r.data),
    });
}

export function useResumoGeral() {
  return useQuery({
    queryKey: chavesLojas.resumoGeral,
    queryFn: () => api.get("/lojas/resumo-geral").then((r) => r.data),
  });
}

function useInvalidarLojas() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: chavesLojas.todas });
}

// Cria (sem id) ou edita (com id) uma loja. Também usado para ativar/desativar.
export function useSalvarLoja() {
  const invalidar = useInvalidarLojas();
  return useMutation({
    mutationFn: ({ id, dados }) =>
      (id ? api.put(`/lojas/${id}`, dados) : api.post("/lojas", dados)).then((r) => r.data),
    onSuccess: invalidar,
  });
}

export function useCriarUsuario() {
  const invalidar = useInvalidarLojas();
  return useMutation({
    mutationFn: ({ lojaId, dados }) =>
      api.post(`/lojas/${lojaId}/usuarios`, dados).then((r) => r.data),
    onSuccess: invalidar,
  });
}
