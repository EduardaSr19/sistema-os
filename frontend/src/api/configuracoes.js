import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./axios.js";

const CHAVE = ["configuracoes"];

// Padrões da loja para cada OS nova: { garantiaMeses, termoGarantia, observacoes }.
export function useConfiguracoes({ habilitado = true } = {}) {
  return useQuery({
    queryKey: CHAVE,
    queryFn: () => api.get("/configuracoes").then((r) => r.data),
    enabled: habilitado,
  });
}

export function useSalvarConfiguracoes() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados) => api.put("/configuracoes", dados).then((r) => r.data),
    onSuccess: (salvas) => queryClient.setQueryData(CHAVE, salvas),
  });
}
