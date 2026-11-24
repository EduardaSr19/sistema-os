// Caixa de erro no topo de um formulário (ex.: erro devolvido pela API ao salvar).
export function Alerta({ children }) {
  if (!children) return null;
  return (
    <div
      role="alert"
      className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-200"
    >
      {children}
    </div>
  );
}
