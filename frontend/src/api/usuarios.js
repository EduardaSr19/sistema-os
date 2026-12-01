import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./axios.js";
import { chavesLojas } from "./lojas.js";

export const chavesUsuarios = {
  equipe: ["usuarios", "equipe"],
};

// Equipe da loja (tela do admin).
export function useEquipe() {
  return useQuery({
    queryKey: chavesUsuarios.equipe,
    queryFn: () => api.get("/usuarios").then((r) => r.data),
  });
}

// Usuários aparecem na Equipe (admin) e em Lojas (SUPERADMIN): atualiza as duas.
function useInvalidarUsuarios() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: chavesUsuarios.equipe });
    queryClient.invalidateQueries({ queryKey: chavesLojas.todas });
  };
}

// Cria (sem id) ou edita (com id) um usuário.
// Criar devolve { usuario, senhaTemporaria }; editar devolve o usuário.
// lojaId: só o SUPERADMIN informa (o admin da loja usa a própria).
export function useSalvarUsuario({ lojaId } = {}) {
  const invalidar = useInvalidarUsuarios();
  return useMutation({
    mutationFn: ({ id, dados }) =>
      (id
        ? api.put(`/usuarios/${id}`, dados)
        : api.post("/usuarios", dados, { params: { lojaId } })
      ).then((r) => r.data),
    onSuccess: invalidar,
  });
}

// Gera a senha temporária de quem esqueceu a sua. Devolve { senhaTemporaria }.
export function useRedefinirSenha() {
  const invalidar = useInvalidarUsuarios();
  return useMutation({
    mutationFn: (usuarioId) =>
      api.post(`/usuarios/${usuarioId}/redefinir-senha`).then((r) => r.data),
    onSuccess: invalidar,
  });
}

// O próprio usuário troca a senha. Devolve o usuário atualizado.
export function useTrocarSenha() {
  return useMutation({
    mutationFn: (dados) => api.put("/auth/senha", dados).then((r) => r.data),
  });
}
