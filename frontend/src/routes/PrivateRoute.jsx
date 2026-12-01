import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { Carregando } from "../components/ui/Carregando.jsx";

export const ROTA_TROCAR_SENHA = "/trocar-senha";

export function PrivateRoute({ children, roles }) {
  const { user, carregando } = useAuth();
  const { pathname } = useLocation();

  if (carregando) return <Carregando telaCheia />;

  if (!user) return <Navigate to="/login" replace />;

  // Com senha temporária, a única tela liberada é a de criar a senha nova
  // (a API também recusa o resto até a troca).
  if (user.trocarSenha && pathname !== ROTA_TROCAR_SENHA) {
    return <Navigate to={ROTA_TROCAR_SENHA} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
