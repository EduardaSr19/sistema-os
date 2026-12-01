import { UserCog } from "lucide-react";
import { useEquipe } from "../api/usuarios.js";
import { useAuth } from "../context/AuthContext.jsx";
import { PERFIL_LABEL } from "../lib/perfis.js";
import { AcoesDoUsuario, SituacaoDoUsuario } from "../components/usuarios/AcoesDoUsuario.jsx";
import { BotaoNovoUsuario } from "../components/usuarios/BotaoNovoUsuario.jsx";
import { EstadoVazio } from "../components/ui/EstadoVazio.jsx";
import { Celula, Tabela } from "../components/ui/Tabela.jsx";

const COLUNAS = [
  { titulo: "Nome" },
  { titulo: "E-mail" },
  { titulo: "Perfil" },
  { titulo: "Ações", direita: true },
];

// Usuários da loja: o admin cadastra técnicos, edita, desativa e redefine senhas.
export function Equipe() {
  const { user } = useAuth();
  const consulta = useEquipe();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900">Equipe</h1>
          <p className="mt-1 text-sm text-slate-500">
            Quem é novo ou esqueceu a senha recebe uma temporária e cria a própria ao entrar.
          </p>
        </div>
        <BotaoNovoUsuario />
      </div>

      <Tabela
        colunas={COLUNAS}
        consulta={consulta}
        itens={consulta.data ?? []}
        vazio={<EstadoVazio icone={UserCog} titulo="Nenhum usuário na loja" />}
        linha={(usuario) => {
          const ehVoce = usuario.id === user.id;
          return (
            <tr key={usuario.id} className={`hover:bg-slate-50 ${usuario.ativo ? "" : "opacity-60"}`}>
              <Celula className="font-medium text-slate-900">
                {usuario.nome}
                {ehVoce && <span className="ml-2 text-xs font-normal text-slate-400">(você)</span>}
              </Celula>
              <Celula className="text-slate-600">{usuario.email}</Celula>
              <Celula className="text-slate-600">
                <span className="flex flex-wrap items-center gap-2">
                  {PERFIL_LABEL[usuario.role]}
                  <SituacaoDoUsuario usuario={usuario} />
                </span>
              </Celula>
              <Celula direita>
                <AcoesDoUsuario usuario={usuario} ehVoce={ehVoce} />
              </Celula>
            </tr>
          );
        }}
      />
    </div>
  );
}
