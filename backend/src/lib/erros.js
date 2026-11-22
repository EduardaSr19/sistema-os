// Erro de regra de negócio com o status HTTP que deve chegar ao cliente.
// Os services lançam; o errorHandler converte em resposta { error: mensagem }.
export class ErroApp extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.name = "ErroApp";
    this.status = status;
  }
}
