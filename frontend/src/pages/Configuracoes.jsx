import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useConfiguracoes, useSalvarConfiguracoes } from "../api/configuracoes.js";
import { mensagemDeErro } from "../lib/formatos.js";
import { PreviaDoTermo } from "../components/PreviaDoTermo.jsx";
import { Alerta } from "../components/ui/Alerta.jsx";
import { useAviso } from "../components/ui/Avisos.jsx";
import { Botao } from "../components/ui/Botao.jsx";
import { Campo } from "../components/ui/Campo.jsx";
import { EstadoDaConsulta } from "../components/ui/EstadoDaConsulta.jsx";

// Mesmas regras da API, para avisar antes de enviar.
const configuracoesSchema = z.object({
  garantiaMeses: z.coerce
    .number({ invalid_type_error: "Valor inválido." })
    .int("Use um número inteiro.")
    .min(0, "Não pode ser negativo.")
    .max(120, "Máximo de 120 meses."),
  termoGarantia: z.string().trim().max(5000, "Texto longo demais."),
  observacoes: z.string().trim().max(5000, "Texto longo demais."),
});

// Padrões da loja: vêm preenchidos em cada OS nova e podem ser ajustados nela.
// Alterar aqui não muda as OS que já existem.
export function Configuracoes() {
  const consulta = useConfiguracoes();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-slate-900">Configurações</h1>
        <p className="mt-1 text-sm text-slate-500">
          Valores que vêm preenchidos em cada ordem de serviço nova. As ordens já abertas não mudam.
        </p>
      </div>
      {consulta.data ? (
        <FormularioConfiguracoes configuracoes={consulta.data} />
      ) : (
        <div className="card">
          <EstadoDaConsulta consulta={consulta} />
        </div>
      )}
    </div>
  );
}

function FormularioConfiguracoes({ configuracoes }) {
  const aviso = useAviso();
  const salvar = useSalvarConfiguracoes();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(configuracoesSchema), defaultValues: configuracoes });
  const [garantiaMeses, termoGarantia] = useWatch({
    control,
    name: ["garantiaMeses", "termoGarantia"],
  });

  function enviar(dados) {
    salvar.mutate(dados, { onSuccess: () => aviso.sucesso("Configurações salvas.") });
  }

  return (
    <form onSubmit={handleSubmit(enviar)} className="card space-y-5 p-6" noValidate>
      <Alerta>{salvar.isError && mensagemDeErro(salvar.error, "Erro ao salvar.")}</Alerta>
      <Campo label="Prazo de garantia padrão (meses)" erro={errors.garantiaMeses?.message}>
        <input type="number" min="0" max="120" className="input max-w-[140px]" {...register("garantiaMeses")} />
      </Campo>
      <div>
        <Campo label="Termo de garantia" erro={errors.termoGarantia?.message}>
          <textarea className="input" rows={4} {...register("termoGarantia")} />
        </Campo>
        <PreviaDoTermo termo={termoGarantia} meses={garantiaMeses} />
      </div>
      <Campo label="Observações impressas no comprovante" erro={errors.observacoes?.message}>
        <textarea className="input" rows={3} {...register("observacoes")} />
      </Campo>
      <div className="flex justify-end">
        <Botao type="submit" carregando={salvar.isPending}>
          Salvar
        </Botao>
      </div>
    </form>
  );
}
