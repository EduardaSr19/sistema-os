import { Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { PrivateRoute, ROTA_TROCAR_SENHA } from "./routes/PrivateRoute.jsx";
import { Layout } from "./components/Layout.jsx";
import { LimiteDeErro } from "./components/LimiteDeErro.jsx";
import { TituloDaAba } from "./components/TituloDaAba.jsx";
import { Carregando } from "./components/ui/Carregando.jsx";
import { carregarPagina } from "./lib/carregarPagina.js";

// Cada página vira um arquivo separado, baixado só quando a rota é aberta:
// o técnico não baixa as telas do SUPERADMIN, e o primeiro acesso fica mais leve.
const Login = carregarPagina(() => import("./pages/Login.jsx"), "Login");
const DashboardSuperAdmin = carregarPagina(
  () => import("./pages/DashboardSuperAdmin.jsx"),
  "DashboardSuperAdmin"
);
const Lojas = carregarPagina(() => import("./pages/Lojas.jsx"), "Lojas");
const Dashboard = carregarPagina(() => import("./pages/Dashboard.jsx"), "Dashboard");
const Clientes = carregarPagina(() => import("./pages/Clientes.jsx"), "Clientes");
const OrdensServico = carregarPagina(() => import("./pages/OrdensServico.jsx"), "OrdensServico");
const DetalheOrdem = carregarPagina(() => import("./pages/DetalheOrdem.jsx"), "DetalheOrdem");
const Lixeira = carregarPagina(() => import("./pages/Lixeira.jsx"), "Lixeira");
const Equipe = carregarPagina(() => import("./pages/Equipe.jsx"), "Equipe");
const Configuracoes = carregarPagina(() => import("./pages/Configuracoes.jsx"), "Configuracoes");
const TrocarSenha = carregarPagina(() => import("./pages/TrocarSenha.jsx"), "TrocarSenha");

const PERFIS_LOJA = ["ADMIN_LOJA", "TECNICO"];
const PERFIS_ADMIN_LOJA = ["ADMIN_LOJA"];
const PERFIS_SUPERADMIN = ["SUPERADMIN"];

// O Suspense fica dentro do Layout: enquanto a página baixa, o menu continua na tela.
function Privada({ children, roles }) {
  return (
    <PrivateRoute roles={roles}>
      <Layout>
        <Suspense fallback={<Carregando />}>{children}</Suspense>
      </Layout>
    </PrivateRoute>
  );
}

// Redireciona para o painel certo após login
function HomeRedirect() {
  const { user, carregando } = useAuth();
  if (carregando) return <Carregando telaCheia />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "SUPERADMIN") return <Navigate to="/painel-geral" replace />;
  return <Navigate to="/painel" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <TituloDaAba />
      <BrowserRouter>
        <LimiteDeErro>
          {/* Fallback das páginas fora do Layout (ex.: login) */}
          <Suspense fallback={<Carregando telaCheia />}>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/" element={<HomeRedirect />} />

              {/* SUPERADMIN */}
              <Route path="/painel-geral" element={<Privada roles={PERFIS_SUPERADMIN}><DashboardSuperAdmin /></Privada>} />
              <Route path="/lojas" element={<Privada roles={PERFIS_SUPERADMIN}><Lojas /></Privada>} />

              {/* Loja */}
              <Route path="/painel" element={<Privada roles={PERFIS_LOJA}><Dashboard /></Privada>} />
              <Route path="/ordens" element={<Privada roles={PERFIS_LOJA}><OrdensServico /></Privada>} />
              {/* "nova" tem prioridade sobre ":id" (rota fixa vence a dinâmica) */}
              <Route path="/ordens/nova" element={<Privada roles={PERFIS_LOJA}><DetalheOrdem /></Privada>} />
              <Route path="/ordens/:id" element={<Privada roles={PERFIS_LOJA}><DetalheOrdem /></Privada>} />
              <Route path="/clientes" element={<Privada roles={PERFIS_LOJA}><Clientes /></Privada>} />
              <Route path="/lixeira" element={<Privada roles={PERFIS_ADMIN_LOJA}><Lixeira /></Privada>} />
              <Route path="/equipe" element={<Privada roles={PERFIS_ADMIN_LOJA}><Equipe /></Privada>} />
              <Route path="/configuracoes" element={<Privada roles={PERFIS_ADMIN_LOJA}><Configuracoes /></Privada>} />

              {/* Todos os perfis */}
              <Route path={ROTA_TROCAR_SENHA} element={<Privada><TrocarSenha /></Privada>} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </LimiteDeErro>
      </BrowserRouter>
    </AuthProvider>
  );
}
