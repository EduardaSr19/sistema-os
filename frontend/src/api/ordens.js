import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./axios.js";

// Chaves de cache das OS. Toda alteração invalida ["ordens"], o que atualiza
// listas, detalhes e o resumo do painel de uma vez.
export const chavesOrdens = {
  todas: ["ordens"],
  lista: (filtros) => ["ordens", "lista", filtros],
  detalhe: (id) => ["ordens", "detalhe", id],
  historico: (id) => ["ordens", "historico", id],
  lixeira: (filtros) => ["ordens", "lixeira", filtros],
  resumo: ["ordens", "resumo"],
  faturamentoMensal: ["ordens", "faturamento-mensal"],
};

export function useOrdens(filtros) {
  return useQuery({
    queryKey: chavesOrdens.lista(filtros),
    queryFn: () => api.get("/ordens", { params: filtros }).then((r) => r.data),
    // Mantém a página anterior na tela enquanto a próxima carrega.
    placeholderData: keepPreviousData,
  });
}

export function useOrdem(id) {
  return useQuery({
    queryKey: chavesOrdens.detalhe(id),
    queryFn: () => api.get(`/ordens/${id}`).then((r) => r.data),
    enabled: Boolean(id),
  });
}

// Fica sob ["ordens"]: toda troca de status atualiza o histórico sozinho.
export function useHistoricoOrdem(id) {
  return useQuery({
    queryKey: chavesOrdens.historico(id),
    queryFn: () => api.get(`/ordens/${id}/historico`).then((r) => r.data),
    enabled: Boolean(id),
  });
}

export function useResumoOrdens() {
  return useQuery({
    queryKey: chavesOrdens.resumo,
    queryFn: () => api.get("/ordens/resumo").then((r) => r.data),
  });
}

// [{ mes: "2026-11", valor: 1234.5 }, ...] dos últimos 12 meses. Só o admin da loja
// pode pedir (a API devolve 403 ao técnico), por isso o `habilitado`.
export function useFaturamentoMensal({ habilitado }) {
  return useQuery({
    queryKey: chavesOrdens.faturamentoMensal,
    queryFn: () => api.get("/ordens/faturamento-mensal").then((r) => r.data),
    enabled: habilitado,
  });
}

function useInvalidarOrdens() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: chavesOrdens.todas });
}

// Cria (sem id) ou edita (com id) uma OS.
export function useSalvarOrdem() {
  const queryClient = useQueryClient();
  const invalidar = useInvalidarOrdens();
  return useMutation({
    mutationFn: ({ id, dados }) =>
      (id ? api.put(`/ordens/${id}`, dados) : api.post("/ordens", dados)).then((r) => r.data),
    onSuccess: (ordem) => {
      // A resposta já é a OS completa: a página dela abre sem nova busca.
      queryClient.setQueryData(chavesOrdens.detalhe(ordem.id), ordem);
      return invalidar();
    },
  });
}

export function useAlterarStatus() {
  const invalidar = useInvalidarOrdens();
  return useMutation({
    mutationFn: ({ id, status }) => api.patch(`/ordens/${id}/status`, { status }).then((r) => r.data),
    onSuccess: invalidar,
  });
}

// ----- Lixeira (só admin da loja) -----

export function useOrdensNaLixeira(filtros) {
  return useQuery({
    queryKey: chavesOrdens.lixeira(filtros),
    queryFn: () => api.get("/ordens/lixeira", { params: filtros }).then((r) => r.data),
    placeholderData: keepPreviousData,
  });
}

// "Excluir" uma OS: ela vai para a lixeira e pode ser restaurada.
export function useMoverOrdemParaLixeira() {
  const invalidar = useInvalidarOrdens();
  return useMutation({
    mutationFn: (id) => api.delete(`/ordens/${id}`),
    onSuccess: invalidar,
  });
}

export function useRestaurarOrdem() {
  const invalidar = useInvalidarOrdens();
  return useMutation({
    mutationFn: (id) => api.post(`/ordens/${id}/restaurar`).then((r) => r.data),
    onSuccess: invalidar,
  });
}

// Busca o PDF com o token e abre em nova aba para visualizar/imprimir.
// A aba é aberta antes da requisição: depois de um await, o navegador
// trataria como pop-up e poderia bloquear.
export async function abrirComprovante(id) {
  const aba = window.open("", "_blank");
  try {
    const { data } = await api.get(`/ordens/${id}/comprovante`, { responseType: "blob" });
    const url = URL.createObjectURL(data);
    aba.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (erro) {
    aba.close();
    throw erro;
  }
}
