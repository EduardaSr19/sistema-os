// Valores que vêm preenchidos em cada OS nova (Configurações da loja).
// Usados pelo service de configurações, na criação da OS e no comprovante.

// Textos usados enquanto a loja não define os seus (campo null no banco).
// "{garantia}" é trocado pelo prazo da OS (ver lib/termoGarantia.js).
export const PADROES_DO_SISTEMA = {
  termoGarantia:
    "{garantia} de garantia contra defeito de fábrica na peça ou serviço realizado. " +
    "A garantia não cobre aparelhos molhados ou danificados após o serviço.",
  observacoes:
    "Aparelhos não retirados dentro do prazo de 90 dias estarão sujeitos a desmontagem, " +
    "reciclagem e venda!",
};

// Colunas da loja que guardam as configurações (select do Prisma).
export const COLUNAS_DOS_PADROES = {
  garantiaMesesPadrao: true,
  termoGarantiaPadrao: true,
  observacoesPadrao: true,
};

// Loja do banco -> { garantiaMeses, termoGarantia, observacoes } já com os padrões do sistema.
// null = a loja ainda não escolheu; "" = escolheu não ter o texto.
export function padroesDaLoja(loja) {
  return {
    garantiaMeses: loja.garantiaMesesPadrao,
    termoGarantia: loja.termoGarantiaPadrao ?? PADROES_DO_SISTEMA.termoGarantia,
    observacoes: loja.observacoesPadrao ?? PADROES_DO_SISTEMA.observacoes,
  };
}
