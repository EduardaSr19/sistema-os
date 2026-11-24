import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { LayoutDashboard, LogOut, Menu, Store, Trash2, Users, Wrench, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

const linksLoja = [
  { to: "/painel", label: "Painel", icone: LayoutDashboard, end: true },
  { to: "/ordens", label: "Ordens de serviço", icone: Wrench },
  { to: "/clientes", label: "Clientes", icone: Users },
  { to: "/lixeira", label: "Lixeira", icone: Trash2, somenteAdmin: true },
];

const linksSuperAdmin = [
  { to: "/painel-geral", label: "Painel geral", icone: LayoutDashboard, end: true },
  { to: "/lojas", label: "Lojas", icone: Store },
];

export function Layout({ children }) {
  const { user, logout, isSuperAdmin, isAdminLoja } = useAuth();
  const navigate = useNavigate();
  const links = isSuperAdmin
    ? linksSuperAdmin
    : linksLoja.filter((link) => !link.somenteAdmin || isAdminLoja);
  const [menuAberto, setMenuAberto] = useState(false);

  function sair() { logout(); navigate("/login"); }

  const conteudoMenu = (
    <>
      <div className="mb-8 px-2">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-marca-500 font-display text-lg font-bold text-tinta-950">
            OS
          </span>
          <div>
            <div className="font-display text-sm font-semibold text-white leading-tight">
              {isSuperAdmin ? "Super Admin" : (user?.loja?.nome || "Assistência")}
            </div>
            {isSuperAdmin && (
              <div className="text-xs text-marca-400">Painel geral</div>
            )}
          </div>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {links.map((l) => (
          <NavLink
            key={l.to} to={l.to} end={l.end}
            onClick={() => setMenuAberto(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive ? "bg-marca-500 text-tinta-950" : "text-slate-300 hover:bg-tinta-800 hover:text-white"
              }`
            }
          >
            <l.icone className="h-4 w-4 shrink-0" aria-hidden="true" />
            {l.label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-4 border-t border-tinta-800 pt-4">
        <p className="px-3 text-sm font-medium text-white">{user?.nome}</p>
        <p className="px-3 text-xs text-slate-400">{user?.email}</p>
        <button
          onClick={sair}
          className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-slate-300 hover:bg-tinta-800 hover:text-white"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Sair
        </button>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 shrink-0 flex-col bg-tinta-900 px-4 py-6 text-slate-300 md:flex">
        {conteudoMenu}
      </aside>

      {/* Menu mobile (drawer) */}
      {menuAberto && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-tinta-950/50" onClick={() => setMenuAberto(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-64 max-w-[80vw] flex-col bg-tinta-900 px-4 py-6 text-slate-300 shadow-xl">
            <button
              onClick={() => setMenuAberto(false)}
              aria-label="Fechar menu"
              className="absolute right-3 top-3 text-slate-400 hover:text-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            {conteudoMenu}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMenuAberto(true)}
              aria-label="Abrir menu"
              className="text-slate-600"
            >
              <Menu className="h-6 w-6" aria-hidden="true" />
            </button>
            <span className="font-display text-lg font-semibold">
              {isSuperAdmin ? "Super Admin" : (user?.loja?.nome || "OS")}
            </span>
          </div>
          <button onClick={sair} className="flex items-center gap-1 text-sm text-slate-500">
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sair
          </button>
        </header>
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
