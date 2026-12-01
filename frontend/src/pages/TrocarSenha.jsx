import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate } from "react-router-dom";
import { useTrocarSenha } from "../api/usuarios.js";
import { useAuth } from "../context/AuthContext.jsx";
import { mensagemDeErro } from "../lib/formatos.js";
import { Alerta } from "../components/ui/Alerta.jsx";
import { useAviso } from "../components/ui/Avisos.jsx";
import { Botao } from "../components/ui/Botao.jsx";
import { Campo } from "../components/ui/Campo.jsx";
import { CampoSenha } from "../components/ui/CampoSenha.jsx";

// Mesmas regras da API (backend/src/lib/senha.js), para avisar antes de enviar.
const trocaSchema = z
  .object({
    senhaAtual: z.string().min(1, "Informe a senha atual."),
    novaSenha: z.string().min(6, "A senha precisa ter pelo menos 6 caracteres."),
    confirmacao: z.string(),
  })
  .refine((dados) => dados.confirmacao === dados.novaSenha, {
    path: ["confirmacao"],
    message: "As senhas não conferem.",
  })
  .refine((dados) => dados.novaSenha !== dados.senhaAtual, {
    path: ["novaSenha"],
    message: "A nova senha precisa ser diferente da atual.",
  });

// "Alterar senha" do menu, e também a tela obrigatória de quem entrou com
// senha temporária (o PrivateRoute manda para cá até a troca).
export function TrocarSenha() {
  const { user, atualizarUsuario } = useAuth();
  const navigate = useNavigate();
  const aviso = useAviso();
  const trocar = useTrocarSenha();
  const obrigatoria = user.trocarSenha;
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(trocaSchema),
    defaultValues: { senhaAtual: "", novaSenha: "", confirmacao: "" },
  });

  function enviar({ senhaAtual, novaSenha }) {
    trocar.mutate(
      { senhaAtual, novaSenha },
      {
        onSuccess: (usuario) => {
          atualizarUsuario(usuario);
          aviso.sucesso("Senha alterada.");
          navigate("/", { replace: true });
        },
      }
    );
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-slate-900">
          {obrigatoria ? "Crie uma senha nova" : "Alterar senha"}
        </h1>
        {obrigatoria && (
          <p className="mt-1 text-sm text-slate-500">
            Você entrou com uma senha temporária. Para continuar, escolha a sua senha.
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit(enviar)} className="card space-y-4 p-6" noValidate>
        <Alerta>{trocar.isError && mensagemDeErro(trocar.error, "Erro ao alterar a senha.")}</Alerta>
        <Campo
          label={obrigatoria ? "Senha temporária" : "Senha atual"}
          erro={errors.senhaAtual?.message}
        >
          <CampoSenha className="input" autoComplete="current-password" {...register("senhaAtual")} />
        </Campo>
        <Campo label="Nova senha" erro={errors.novaSenha?.message}>
          <CampoSenha className="input" autoComplete="new-password" {...register("novaSenha")} />
        </Campo>
        <Campo label="Confirme a nova senha" erro={errors.confirmacao?.message}>
          <CampoSenha className="input" autoComplete="new-password" {...register("confirmacao")} />
        </Campo>
        <Botao type="submit" className="w-full" carregando={trocar.isPending}>
          Salvar senha
        </Botao>
      </form>
    </div>
  );
}
