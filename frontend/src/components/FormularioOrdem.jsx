import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { calcularTotais } from "../lib/totais.js";
import { moeda } from "../lib/formatos.js";
import { SeletorCliente } from "./SeletorCliente.jsx";
import { Campo } from "./ui/Campo.jsx";
import { Botao } from "./ui/Botao.jsx";
import { Alerta } from "./ui/Alerta.jsx";
import { PreviaDoTermo } from "./PreviaDoTermo.jsx";

// Validação na tela, para avisar antes de enviar. A regra que vale é a da API.
const texto = z.string().trim();
const dinheiro = z.coerce
  .number({ invalid_type_error: "Valor inválido." })
  .min(0, "Não pode ser negativo.");

const ordemSchema = z.object({
  cliente: z
    .object({ id: z.string(), nome: z.string(), telefone: z.string() })
    .nullable()
    .refine(Boolean, "Selecione o cliente."),
  informacoesAdicionais: texto,
  marca: texto.min(1, "Informe a marca."),
  modelo: texto.min(1, "Informe o modelo."),
  equipamento: texto,
  serie: texto,
  imei: texto,
  senhaAparelho: texto,
  acessorios: texto,
  condicoes: texto,
  defeitoRelatado: texto.min(3, "Descreva o defeito (mínimo de 3 caracteres)."),
  laudoTecnico: texto,
  solucao: texto,
  valorMercadorias: dinheiro,
  valorServicos: dinheiro,
  descontoValor: dinheiro,
  descontoPercentual: dinheiro.max(100, "Máximo de 100%."),
  garantiaMeses: z.coerce
    .number({ invalid_type_error: "Valor inválido." })
    .int("Use um número inteiro.")
    .min(0, "Não pode ser negativo."),
  termoGarantia: texto,
  observacoes: texto,
});

const VAZIO = {
  cliente: null,
  informacoesAdicionais: "",
  marca: "",
  modelo: "",
  equipamento: "",
  serie: "",
  imei: "",
  senhaAparelho: "",
  acessorios: "",
  condicoes: "",
  defeitoRelatado: "",
  laudoTecnico: "",
  solucao: "",
  valorMercadorias: "",
  valorServicos: "",
  descontoValor: "",
  descontoPercentual: "",
  garantiaMeses: 0,
  termoGarantia: "",
  observacoes: "",
};

// Converte a OS da API para os campos do formulário (null vira "" nos inputs).
// OS nova começa com os padrões da loja ({ garantiaMeses, termoGarantia, observacoes },
// definidos em Configurações).
function ordemParaFormulario(ordem, padroes) {
  if (!ordem) return { ...VAZIO, ...padroes };
  const campos = Object.fromEntries(
    Object.keys(VAZIO).map((campo) => [campo, ordem[campo] ?? VAZIO[campo]])
  );
  return { ...campos, cliente: ordem.cliente };
}

// Formulário de criação/edição da OS. Quem usa decide o que fazer ao salvar.
// onSalvar recebe os dados no formato da API (com clienteId).
export function FormularioOrdem({ ordem, padroes, onSalvar, salvando, erroAoSalvar }) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(ordemSchema),
    defaultValues: ordemParaFormulario(ordem, padroes),
  });
  const [garantiaMeses, termoGarantia] = useWatch({
    control,
    name: ["garantiaMeses", "termoGarantia"],
  });

  // Prévia do total, recalculada a cada digitação (a API grava o valor final).
  const [valorMercadorias, valorServicos, descontoValor, descontoPercentual] = useWatch({
    control,
    name: ["valorMercadorias", "valorServicos", "descontoValor", "descontoPercentual"],
  });
  const { total } = calcularTotais({
    valorMercadorias,
    valorServicos,
    descontoValor,
    descontoPercentual,
  });

  function enviar({ cliente, ...dados }) {
    onSalvar({ ...dados, clienteId: cliente.id });
  }

  return (
    <form onSubmit={handleSubmit(enviar)} className="space-y-6" noValidate>
      <Alerta>{erroAoSalvar}</Alerta>

      <Secao titulo="Destinatário">
        <Campo label="Cliente *" erro={errors.cliente?.message}>
          {({ id }) => (
            <Controller
              name="cliente"
              control={control}
              render={({ field }) => (
                <SeletorCliente id={id} cliente={field.value} onSelecionar={field.onChange} />
              )}
            />
          )}
        </Campo>
        <Campo label="Informações adicionais">
          <input className="input" {...register("informacoesAdicionais")} />
        </Campo>
      </Secao>

      <Secao titulo="Objeto do conserto">
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo label="Marca *" erro={errors.marca?.message}>
            <input className="input" {...register("marca")} />
          </Campo>
          <Campo label="Modelo *" erro={errors.modelo?.message}>
            <input className="input" {...register("modelo")} />
          </Campo>
          <Campo label="Equipamento">
            <input
              className="input"
              placeholder="Ex.: Smartphone, tablet…"
              {...register("equipamento")}
            />
          </Campo>
          <Campo label="Série">
            <input className="input" {...register("serie")} />
          </Campo>
          <Campo label="IMEI">
            <input className="input" {...register("imei")} />
          </Campo>
          <Campo label="Senha do aparelho">
            <input className="input" autoComplete="off" {...register("senhaAparelho")} />
          </Campo>
        </div>
        <Campo label="Acessórios entregues">
          <input
            className="input"
            placeholder="Ex.: capa, carregador…"
            {...register("acessorios")}
          />
        </Campo>
        <Campo label="Condições">
          <input
            className="input"
            placeholder="Ex.: tela quebrada, riscos…"
            {...register("condicoes")}
          />
        </Campo>
      </Secao>

      <Secao titulo="Serviço">
        <Campo label="Defeitos relatados *" erro={errors.defeitoRelatado?.message}>
          <textarea className="input" rows={2} {...register("defeitoRelatado")} />
        </Campo>
        <Campo label="Laudo técnico">
          <textarea className="input" rows={2} {...register("laudoTecnico")} />
        </Campo>
        <Campo label="Solução">
          <textarea className="input" rows={2} {...register("solucao")} />
        </Campo>
      </Secao>

      <Secao titulo="Totais">
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo label="Total de mercadorias (R$)" erro={errors.valorMercadorias?.message}>
            <input
              type="number"
              step="0.01"
              min="0"
              className="input"
              {...register("valorMercadorias")}
            />
          </Campo>
          <Campo label="Total de serviços (R$)" erro={errors.valorServicos?.message}>
            <input
              type="number"
              step="0.01"
              min="0"
              className="input"
              {...register("valorServicos")}
            />
          </Campo>
          <Campo label="Desconto (R$)" erro={errors.descontoValor?.message}>
            <input
              type="number"
              step="0.01"
              min="0"
              className="input"
              {...register("descontoValor")}
            />
          </Campo>
          <Campo label="Desconto (%)" erro={errors.descontoPercentual?.message}>
            <input
              type="number"
              step="0.01"
              min="0"
              max="100"
              className="input"
              {...register("descontoPercentual")}
            />
          </Campo>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-marca-50 px-4 py-2 ring-1 ring-marca-400">
          <span className="text-sm font-semibold text-marca-700">Total</span>
          <span className="font-display text-lg font-bold text-slate-900">{moeda(total)}</span>
        </div>
      </Secao>

      <Secao titulo="Garantia">
        <div className="grid gap-3 sm:grid-cols-[140px_1fr]">
          <Campo label="Garantia (meses)" erro={errors.garantiaMeses?.message}>
            <input type="number" min="0" className="input" {...register("garantiaMeses")} />
          </Campo>
          <div>
            <Campo label="Termo de garantia">
              <textarea className="input" rows={2} {...register("termoGarantia")} />
            </Campo>
            <PreviaDoTermo termo={termoGarantia} meses={garantiaMeses} />
          </div>
        </div>
      </Secao>

      <Secao titulo="Observações">
        <Campo label="Observações impressas no comprovante">
          <textarea className="input" rows={2} {...register("observacoes")} />
        </Campo>
      </Secao>

      <div className="flex justify-end">
        <Botao type="submit" carregando={salvando}>
          Salvar
        </Botao>
      </div>
    </form>
  );
}

function Secao({ titulo, children }) {
  return (
    <section className="card space-y-3 p-5">
      <h2 className="text-xs font-bold uppercase tracking-wide text-marca-600">{titulo}</h2>
      {children}
    </section>
  );
}
