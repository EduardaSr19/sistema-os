import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { Carregando } from "../components/ui/Carregando.jsx";

export function PrivateRoute({ children, roles }) {
  const { user, carregando } = useAuth();

  if (carregando) return <Carregando telaCheia />;

  if (!user) return <Navigate to="/login" replace />;

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
