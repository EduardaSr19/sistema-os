import { mensagemDeErro } from "../../lib/formatos.js";

// O que mostrar enquanto uma consulta do TanStack Query não tem dados:
// carregando, ou o erro com a opção de tentar de novo.
// Devolve null quando os dados chegaram (a tela desenha o conteúdo).
export function EstadoDaConsulta({ consulta, className = "px-5 py-8" }) {
  if (consulta.isPending) {
    return (
      <p className={`${className} text-center text-sm text-slate-400`} role="status">
        Carregando…
      </p>
    );
  }

  if (consulta.isError) {
    return (
      <div className={`${className} text-center text-sm`} role="alert">
        <p className="text-rose-600">
          {mensagemDeErro(consulta.error, "Não foi possível carregar os dados.")}
        </p>
        <button
          type="button"
          onClick={() => consulta.refetch()}
          className="mt-2 font-medium text-marca-600 hover:underline"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  return null;
}
