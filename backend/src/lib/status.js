// Rótulos legíveis de cada status, usados no comprovante em PDF.
// Precisam bater com o enum StatusOS (schema.prisma) e com frontend/src/lib/status.js:
// o teste test/consistencia.test.js confere.
export const STATUS_LABEL = {
  ABERTA: "Aberta",
  EM_ANALISE: "Em análise",
  AGUARDANDO_APROVACAO: "Aguardando aprovação",
  APROVADA: "Aprovada",
  EM_REPARO: "Em reparo",
  CONCLUIDA: "Concluída",
  ENTREGUE: "Entregue",
  CANCELADA: "Cancelada",
};
