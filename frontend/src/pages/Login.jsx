import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { mensagemDeErro } from "../lib/formatos.js";
import { Alerta } from "../components/ui/Alerta.jsx";
import { Botao } from "../components/ui/Botao.jsx";
import { Campo } from "../components/ui/Campo.jsx";

const loginSchema = z.object({
  email: z.string().trim().email("Informe um e-mail válido."),
  senha: z.string().min(1, "Informe a senha."),
});

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [erro, setErro] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: "", senha: "" } });

  async function enviar({ email, senha }) {
    setErro("");
    try {
      await login(email, senha);
      navigate("/");
    } catch (err) {
      setErro(mensagemDeErro(err, "Não foi possível entrar."));
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-tinta-900 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-xl bg-marca-500 font-display text-xl font-bold text-tinta-950">
            OS
          </span>
          <h1 className="font-display text-2xl font-semibold text-white">Assistência Técnica</h1>
          <p className="mt-1 text-sm text-slate-400">Entre para gerenciar as ordens de serviço.</p>
        </div>

        <form onSubmit={handleSubmit(enviar)} className="card space-y-4 p-6" noValidate>
          <Alerta>{erro}</Alerta>
          <Campo label="E-mail" erro={errors.email?.message}>
            <input type="email" className="input" autoComplete="email" {...register("email")} />
          </Campo>
          <Campo label="Senha" erro={errors.senha?.message}>
            <input
              type="password"
              className="input"
              autoComplete="current-password"
              {...register("senha")}
            />
          </Campo>
          <Botao
            type="submit"
            className="w-full"
            carregando={isSubmitting}
            textoCarregando="Entrando…"
          >
            Entrar
          </Botao>
        </form>
      </div>
    </div>
  );
}
