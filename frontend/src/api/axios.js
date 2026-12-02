import axios from "axios";
import { guardarMotivoDaSaida } from "../lib/sessao.js";

// Em dev o Vite faz proxy de /api para o backend (ver vite.config.js).
// Em produção, defina VITE_API_URL no .env do frontend.
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
});

export const CHAVE_DO_TOKEN = "os.token";

export function setToken(token) {
  if (token) {
    localStorage.setItem(CHAVE_DO_TOKEN, token);
  } else {
    localStorage.removeItem(CHAVE_DO_TOKEN);
  }
}

export function getToken() {
  return localStorage.getItem(CHAVE_DO_TOKEN);
}

// Anexa o token em toda requisição.
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Sessão encerrada pela API (expirou, saiu em outro lugar, senha redefinida...):
// limpa a sessão e volta ao login, que mostra o motivo.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && getToken()) {
      guardarMotivoDaSaida(err.response.data?.error);
      setToken(null);
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);
