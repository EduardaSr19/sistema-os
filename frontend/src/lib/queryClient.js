import { QueryClient } from "@tanstack/react-query";

// Erros 4xx (não encontrado, sem permissão...) não melhoram tentando de novo.
function deveTentarDeNovo(tentativas, erro) {
  const status = erro?.response?.status;
  if (status >= 400 && status < 500) return false;
  return tentativas < 2;
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Dados recém-buscados são reaproveitados ao trocar de tela por 30s.
      staleTime: 30_000,
      retry: deveTentarDeNovo,
      refetchOnWindowFocus: false,
    },
  },
});
