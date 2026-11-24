const formatoMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const formatoDataHora = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
});

// Ex.: "23/11/2026, 14:32", no fuso de quem está vendo.
export function dataHora(valor) {
  return formatoDataHora.format(new Date(valor));
}

const formatoRelativo = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });

// Da maior para a menor; a primeira que couber no intervalo é a usada.
const UNIDADES_EM_SEGUNDOS = [
  ["year", 365 * 24 * 60 * 60],
  ["month", 30 * 24 * 60 * 60],
  ["week", 7 * 24 * 60 * 60],
  ["day", 24 * 60 * 60],
  ["hour", 60 * 60],
  ["minute", 60],
];

// Ex.: "agora", "há 5 minutos", "ontem", "há 3 dias", "há 2 meses".
// Arredonda para baixo: 13 dias é "há 1 semana", nunca "há 2 semanas".
export function tempoRelativo(valor, agora = Date.now()) {
  const segundos = (new Date(valor).getTime() - agora) / 1000;
  const unidade = UNIDADES_EM_SEGUNDOS.find(([, tamanho]) => Math.abs(segundos) >= tamanho);
  if (!unidade) return "agora";
  const [nome, tamanho] = unidade;
  return formatoRelativo.format(Math.trunc(segundos / tamanho), nome);
}

// Aceita número ou texto (o Prisma devolve Decimal como string).
export function moeda(valor) {
  return formatoMoeda.format(Number(valor) || 0);
}

// Mensagem de erro que a API devolve ({ error }), ou um texto padrão.
export function mensagemDeErro(erro, padrao = "Algo deu errado. Tente novamente.") {
  return erro?.response?.data?.error || padrao;
}
