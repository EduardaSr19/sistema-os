// O Express 4 não captura erros de funções async: sem isto, um erro vira uma
// promise rejeitada e a requisição fica sem resposta. Encaminha qualquer erro
// do controller para o errorHandler, sem precisar de try/catch em cada um.
export function capturarErros(controller) {
  return (req, res, next) => Promise.resolve(controller(req, res, next)).catch(next);
}
