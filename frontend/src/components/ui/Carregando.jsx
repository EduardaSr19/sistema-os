// Indicador de carregamento: em tela cheia (antes de saber quem está logado)
// ou dentro do layout (enquanto a página abre, o menu continua visível).
export function Carregando({ telaCheia = false }) {
  return (
    <div
      role="status"
      className={`flex items-center justify-center text-sm text-slate-400 ${telaCheia ? "h-screen" : "py-16"}`}
    >
      Carregando…
    </div>
  );
}
