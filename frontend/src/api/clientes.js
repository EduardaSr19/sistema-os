import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./axios.js";
import { chavesOrdens } from "./ordens.js";

export const chavesClientes = {
  todos: ["clientes"],
  lista: (filtros) => ["clientes", "lista", filtros],
  lixeira: (filtros) => ["clientes", "lixeira", filtros],
};

export function useClientes(filtros) {
  return useQuery({
    queryKey: chavesClientes.lista(filtros),
    queryFn: () => api.get("/clientes", { params: filtros }).then((r) => r.data),
    placeholderData: keepPreviousData,
  });
}

// Clientes aparecem nas OS (nome e telefone) e no resumo do painel:
// qualquer alteração atualiza os dois.
function useInvalidarClientes() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: chavesClientes.todos }),
      queryClient.invalidateQueries({ queryKey: chavesOrdens.todas }),
    ]);
}

// Cria (sem id) ou edita (com id) um cliente.
export function useSalvarCliente() {
  const invalidar = useInvalidarClientes();
  return useMutation({
    mutationFn: ({ id, dados }) =>
      (id ? api.put(`/clientes/${id}`, dados) : api.post("/clientes", dados)).then((r) => r.data),
    onSuccess: invalidar,
  });
}

// ----- Lixeira (só admin da loja) -----

export function useClientesNaLixeira(filtros) {
  return useQuery({
    queryKey: chavesClientes.lixeira(filtros),
    queryFn: () => api.get("/clientes/lixeira", { params: filtros }).then((r) => r.data),
    placeholderData: keepPreviousData,
  });
}

// "Excluir" um cliente: ele vai para a lixeira e pode ser restaurado.
export function useMoverClienteParaLixeira() {
  const invalidar = useInvalidarClientes();
  return useMutation({
    mutationFn: (id) => api.delete(`/clientes/${id}`),
    onSuccess: invalidar,
  });
}

export function useRestaurarCliente() {
  const invalidar = useInvalidarClientes();
  return useMutation({
    mutationFn: (id) => api.post(`/clientes/${id}/restaurar`).then((r) => r.data),
    onSuccess: invalidar,
  });
}
