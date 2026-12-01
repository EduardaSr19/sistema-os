import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useSalvarUsuario } from "../../api/usuarios.js";
import { mensagemDeErro } from "../../lib/formatos.js";
import { PERFIL_LABEL } from "../../lib/perfis.js";
import { Alerta } from "../ui/Alerta.jsx";
import { Botao } from "../ui/Botao.jsx";
import { Campo } from "../ui/Campo.jsx";

// Perfis que a equipe de uma loja pode ter (mesmos da API).
const PERFIS = ["TECNICO", "ADMIN_LOJA"];

// Mesmas regras da API, para avisar antes de enviar.
const usuarioSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome (mínimo de 2 caracteres)."),
  email: z.string().trim().email("Informe um e-mail válido."),
  // Fica de fora (undefined) quando o campo está travado: o próprio perfil não se altera.
  role: z.enum(PERFIS).optional(),
});

// Cria (usuario = null) ou edita um usuário da loja. Não tem campo de senha:
// o usuário novo recebe uma senha temporária (ver onCriado).
// ehVoce: o próprio admin não muda o seu perfil (a API também recusa).
export function FormularioUsuario({ usuario, lojaId, ehVoce = false, onCriado, onConcluir }) {
  const salvar = useSalvarUsuario({ lojaId });
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(usuarioSchema),
    defaultValues: usuario
      ? { nome: usuario.nome, email: usuario.email, role: usuario.role }
      : { nome: "", email: "", role: "TECNICO" },
  });

  function enviar(dados) {
    salvar.mutate(
      { id: usuario?.id, dados },
      {
        onSuccess: (resposta) => (usuario ? onConcluir() : onCriado(resposta)),
      }
    );
  }

  return (
    <form onSubmit={handleSubmit(enviar)} className="space-y-4" noValidate>
      <Alerta>{salvar.isError && mensagemDeErro(salvar.error, "Erro ao salvar o usuário.")}</Alerta>
      <Campo label="Nome *" erro={errors.nome?.message}>
        <input className="input" {...register("nome")} />
      </Campo>
      <Campo label="E-mail *" erro={errors.email?.message}>
        <input type="email" className="input" autoComplete="off" {...register("email")} />
      </Campo>
      <Campo label="Perfil">
        {/* disabled pelo register: o react-hook-form deixa o valor de fora do envio. */}
        <select className="input" {...register("role", { disabled: ehVoce })}>
          {PERFIS.map((perfil) => (
            <option key={perfil} value={perfil}>
              {PERFIL_LABEL[perfil]}
            </option>
          ))}
        </select>
      </Campo>
      {ehVoce && (
        <p className="text-xs text-slate-500">Você não pode alterar o seu próprio perfil.</p>
      )}
      {!usuario && (
        <p className="text-xs text-slate-500">
          O sistema gera uma senha temporária para você passar à pessoa. No primeiro acesso, ela
          cria a própria senha.
        </p>
      )}
      <div className="flex justify-end gap-2 pt-2">
        <Botao variante="secundario" onClick={onConcluir}>
          Cancelar
        </Botao>
        <Botao type="submit" carregando={salvar.isPending}>
          {usuario ? "Salvar" : "Criar usuário"}
        </Botao>
      </div>
    </form>
  );
}
