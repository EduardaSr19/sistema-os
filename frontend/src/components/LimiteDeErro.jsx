import { Component } from "react";

// Captura erros de renderização (ex.: uma página que não conseguiu carregar)
// e mostra uma mensagem com a opção de recarregar, em vez de uma tela branca.
export class LimiteDeErro extends Component {
  state = { erro: null };

  static getDerivedStateFromError(erro) {
    return { erro };
  }

  render() {
    if (!this.state.erro) return this.props.children;

    return (
      <div role="alert" className="flex h-screen flex-col items-center justify-center gap-3 px-4">
        <p className="text-center text-slate-600">
          Não foi possível abrir esta página. Verifique a conexão e tente de novo.
        </p>
        <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
          Recarregar
        </button>
      </div>
    );
  }
}
