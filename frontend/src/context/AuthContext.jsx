import { createContext, useContext, useEffect, useState } from "react";
import { api, setToken, getToken } from "../api/axios.js";
import { queryClient } from "../lib/queryClient.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    async function carregar() {
      if (!getToken()) { setCarregando(false); return; }
      try {
        const { data } = await api.get("/auth/me");
        setUser(data);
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
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }

  function logout() {
    queryClient.clear();
    setToken(null);
    setUser(null);
  }

  // Após trocar a senha, a API devolve o usuário atualizado (ex.: trocarSenha: false).
  const atualizarUsuario = setUser;

  const isSuperAdmin = user?.role === "SUPERADMIN";
  const isAdminLoja  = user?.role === "ADMIN_LOJA";
  const isTecnico    = user?.role === "TECNICO";

  return (
    <AuthContext.Provider value={{ user, carregando, login, logout, atualizarUsuario, isSuperAdmin, isAdminLoja, isTecnico }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de <AuthProvider>.");
  return ctx;
}
