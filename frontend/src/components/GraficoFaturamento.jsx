import { ChartColumn } from "lucide-react";
import { moeda } from "../lib/formatos.js";
import { EstadoVazio } from "./ui/EstadoVazio.jsx";

const formatoEixo = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});
// Os meses chegam como "2026-11"; o fuso UTC evita que o dia 1º vire o mês anterior.
const formatoMesCurto = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });
const formatoMesLongo = new Intl.DateTimeFormat("pt-BR", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const dataDoMes = (mes) => new Date(`${mes}-01T00:00:00Z`);
const mesCurto = (mes) => formatoMesCurto.format(dataDoMes(mes)).replace(".", "");
const mesLongo = (mes) => formatoMesLongo.format(dataDoMes(mes));

// Marcas do eixo com passo "redondo" (1, 2 ou 5 × 10ⁿ): 0, 500, 1.000, 1.500, 2.000.
function marcasDoEixo(maior, divisoes = 4) {
  const passoMinimo = maior / divisoes;
  const potencia = 10 ** Math.floor(Math.log10(passoMinimo));
  const passo = [1, 2, 5, 10].map((m) => m * potencia).find((p) => p >= passoMinimo);
  return Array.from({ length: divisoes + 1 }, (_, i) => i * passo);
}

// Faturamento (OS entregues) dos últimos meses, em colunas.
// meses: [{ mes: "2026-11", valor: 1234.5 }], do mais antigo ao atual.
export function GraficoFaturamento({ meses }) {
  const maior = Math.max(...meses.map((m) => m.valor));
  const total = meses.reduce((soma, m) => soma + m.valor, 0);

  return (
    <section className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">Faturamento mensal</h2>
          <p className="text-sm text-slate-500">OS entregues nos últimos {meses.length} meses</p>
        </div>
        <p className="text-right">
          <span className="block font-display text-2xl font-bold text-slate-900">
            {moeda(total)}
          </span>
          <span className="text-xs text-slate-500">no período</span>
        </p>
      </div>

      {maior === 0 ? (
        <EstadoVazio
          icone={ChartColumn}
          titulo="Nenhuma entrega no período"
          descricao="O faturamento aparece aqui quando as ordens forem marcadas como entregues."
        />
      ) : (
        <Colunas meses={meses} marcas={marcasDoEixo(maior)} />
      )}
    </section>
  );
}

function Colunas({ meses, marcas }) {
  const topo = marcas.at(-1);
  const altura = (valor) => `${(valor / topo) * 100}%`;

  return (
    <>
      <div className="mt-8 flex gap-3">
        {/* Eixo Y */}
        <div className="relative h-48 w-16 shrink-0 text-right text-xs tabular-nums text-slate-400">
          {marcas.map((valor) => (
            <span
              key={valor}
              className="absolute right-0 translate-y-1/2"
              style={{ bottom: altura(valor) }}
            >
              {formatoEixo.format(valor)}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative h-48">
            {marcas.map((valor) => (
              <div
                key={valor}
                className={`absolute inset-x-0 border-t ${valor === 0 ? "border-slate-300" : "border-slate-100"}`}
                style={{ bottom: altura(valor) }}
              />
            ))}
            <div className="relative flex h-full items-end">
              {meses.map((item, i) => (
                <Coluna
                  key={item.mes}
                  {...item}
                  altura={altura(item.valor)}
                  atual={i === meses.length - 1}
                />
              ))}
            </div>
          </div>
          <div className="mt-2 flex text-xs text-slate-500" aria-hidden="true">
            {meses.map((item, i) => (
              <span
                key={item.mes}
                className={`flex-1 text-center ${i === meses.length - 1 ? "font-semibold text-slate-700" : ""}`}
              >
                {mesCurto(item.mes)}
              </span>
            ))}
          </div>
        </div>
      </div>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-slate-500 hover:text-slate-700">
          Ver em tabela
        </summary>
        <table className="mt-2 w-full max-w-sm">
          <tbody className="divide-y divide-slate-100">
            {meses.map((item) => (
              <tr key={item.mes}>
                <td className="py-1 capitalize text-slate-600">{mesLongo(item.mes)}</td>
                <td className="py-1 text-right tabular-nums text-slate-900">{moeda(item.valor)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}

// Uma coluna. A área de toque é a faixa inteira do mês (não só a barra),
// e o valor aparece ao passar o mouse ou focar pelo teclado.
// Só o mês atual tem o valor escrito acima da barra.
function Coluna({ mes, valor, altura, atual }) {
  return (
    <div
      tabIndex={0}
      role="img"
      aria-label={`${mesLongo(mes)}: ${moeda(valor)}`}
      className="group relative flex h-full flex-1 items-end justify-center px-px outline-none hover:bg-slate-50 focus-visible:bg-slate-50"
    >
      {atual && valor > 0 && (
        <span
          className="absolute whitespace-nowrap text-xs font-semibold text-slate-700"
          style={{ bottom: `calc(${altura} + 4px)` }}
          aria-hidden="true"
        >
          {formatoEixo.format(valor)}
        </span>
      )}
      <div className="w-full max-w-[24px] rounded-t bg-marca-600" style={{ height: altura }} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-tinta-900 px-2 py-1 text-xs text-white shadow-lg ring-1 ring-tinta-800 group-hover:block group-focus-visible:block"
      >
        <p className="font-semibold">{moeda(valor)}</p>
        <p className="capitalize text-tinta-300">{mesLongo(mes)}</p>
      </div>
    </div>
  );
}
