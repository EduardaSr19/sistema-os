const VARIANTES = {
  primario: "btn-primary",
  secundario: "btn-ghost",
  // Ações dentro de tabelas e listas, com aparência de link.
  texto: "font-medium text-marca-600 hover:underline disabled:opacity-50",
  neutro: "font-medium text-slate-600 hover:underline disabled:opacity-50",
  perigo: "font-medium text-rose-600 hover:underline disabled:opacity-50",
};

// Botão padrão do sistema. `carregando` desabilita e troca o texto,
// evitando clique duplo enquanto a requisição não termina.
export function Botao({
  variante = "primario",
  carregando = false,
  textoCarregando = "Salvando…",
  type = "button",
  className = "",
  disabled,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={`${VARIANTES[variante]} ${className}`}
      disabled={disabled || carregando}
      {...props}
    >
      {carregando ? textoCarregando : children}
    </button>
  );
}
