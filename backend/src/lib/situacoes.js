// Recortes das OS que o painel conta e a lista filtra (?situacao=...).
// Os dois usam esta mesma regra, então o número do card sempre bate com a lista.

// Status contados como "em andamento". Cópia em frontend/src/lib/status.js
// (o teste test/unidade/consistencia.test.js confere).
export const STATUS_EM_ANDAMENTO = ["EM_ANALISE", "AGUARDANDO_APROVACAO", "APROVADA", "EM_REPARO"];

// Mesmo prazo do termo padrão: "Aparelhos não retirados dentro do prazo de 90 dias...".
export const DIAS_PARA_PARADO = 90;

export const SITUACOES = ["em_andamento", "atrasadas", "paradas"];

const UM_DIA_MS = 24 * 60 * 60 * 1000;
const formatoDiaSaoPaulo = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" });

// A previsão é gravada como data pura (o formulário manda "2026-11-24", que vira
// meia-noite UTC daquele dia). Por isso "hoje" também é meia-noite UTC, mas do
// dia atual no calendário de São Paulo: a OS só atrasa depois que o dia previsto acaba.
function inicioDeHoje(agora) {
  return new Date(`${formatoDiaSaoPaulo.format(agora)}T00:00:00Z`);
}

// Condição (where do Prisma) de cada situação.
export function filtroDaSituacao(situacao, agora = new Date()) {
  switch (situacao) {
    case "em_andamento":
      return { status: { in: STATUS_EM_ANDAMENTO } };
    // Passou da previsão e o serviço ainda não terminou.
    case "atrasadas":
      return {
        status: { notIn: ["CONCLUIDA", "ENTREGUE", "CANCELADA"] },
        dataPrevisao: { lt: inicioDeHoje(agora) },
      };
    // Aparelho ainda na loja (não entregue) há mais de 90 dias desde a entrada.
    // Canceladas ficam de fora: não há status que diga se o aparelho já foi devolvido.
    case "paradas":
      return {
        status: { notIn: ["ENTREGUE", "CANCELADA"] },
        dataEntrada: { lt: new Date(agora.getTime() - DIAS_PARA_PARADO * UM_DIA_MS) },
      };
    default:
      throw new Error(`Situação desconhecida: ${situacao}`);
  }
}

// "2026-11": o mês, no fuso de São Paulo, em que a data cai.
const formatoMesSaoPaulo = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
});

export function mesEmSaoPaulo(data) {
  return formatoMesSaoPaulo.format(data).slice(0, 7);
}

// Os últimos `quantidade` meses, do mais antigo ao atual: ["2025-12", ..., "2026-11"].
export function ultimosMeses(quantidade, agora = new Date()) {
  const [ano, mes] = mesEmSaoPaulo(agora).split("-").map(Number);
  return Array.from({ length: quantidade }, (_, i) => {
    const data = new Date(Date.UTC(ano, mes - 1 - (quantidade - 1 - i), 1));
    return data.toISOString().slice(0, 7);
  });
}
