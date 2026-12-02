import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, setToken, getToken } from "../api/axios.js";
import { useVigiaDaSessao } from "../hooks/useVigiaDaSessao.js";
import { queryClient } from "../lib/queryClient.js";
import { guardarMotivoDaSaida, limparMotivoDaSaida, prazosDaSessao } from "../lib/sessao.js";

const AuthContext = createContext(null);

// Avisa a API que a sessão acabou, sem esperar a resposta: a tela sai na hora.
// O token vai no cabeçalho porque já foi apagado quando a requisição sai.
function encerrarSessaoNaApi(token) {
  api.post("/auth/sair", null, { headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // Quando a sessão termina, no relógio deste aparelho (lib/sessao.js).
  const [prazos, setPrazos] = useState(null);
  const [carregando, setCarregando] = useState(true);

  function iniciarSessao({ user: usuario, sessao }) {
    setUser(usuario);
    setPrazos(prazosDaSessao(sessao));
  }

  useEffect(() => {
    async function carregar() {
      if (!getToken()) {
        setCarregando(false);
        return;
      }
      try {
        const { data } = await api.get("/auth/me");
        iniciarSessao(data);
      } catch {
        setToken(null);
      } finally {
        setCarregando(false);
      }
    }
    carregar();
  }, []);

  async function login(email, senha) {
    const { data } = await api.post("/auth/login", { email, senha });
    // O cache é da sessão anterior: outra pessoa (ou loja) não pode ver esses dados.
    queryClient.clear();
    limparMotivoDaSaida();
    setToken(data.token);
    iniciarSessao(data);
    return data.user;
  }

  const logout = useCallback(() => {
    const token = getToken();
    queryClient.clear();
    setToken(null);
    setUser(null);
    setPrazos(null);
    if (token) encerrarSessaoNaApi(token);
  }, []);

  // Venceu ou ficou parada: sai e mostra o motivo no login.
  const expirar = useCallback(
    (motivo) => {
      guardarMotivoDaSaida(motivo);
      logout();
      window.location.href = "/login";
    },
    [logout]
  );
  useVigiaDaSessao(prazos, expirar);

  // Após trocar a senha, a API devolve o usuário atualizado (ex.: trocarSenha: false).
  const atualizarUsuario = setUser;

  const isSuperAdmin = user?.role === "SUPERADMIN";
  const isAdminLoja = user?.role === "ADMIN_LOJA";
  const isTecnico = user?.role === "TECNICO";

  return (
    <AuthContext.Provider
      value={{
        user,
        carregando,
        login,
        logout,
        atualizarUsuario,
        isSuperAdmin,
        isAdminLoja,
        isTecnico,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de <AuthProvider>.");
  return ctx;
}
