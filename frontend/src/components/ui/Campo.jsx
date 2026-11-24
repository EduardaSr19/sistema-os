import { cloneElement, useId } from "react";

const CLASSE_DE_ERRO = "border-rose-400 focus:border-rose-500 focus:ring-rose-500";

// Rótulo + campo + mensagem de validação.
// O filho (input, select, textarea) recebe o id, o destaque de erro e o
// aria-invalid, para o leitor de tela anunciar o problema.
// Para componentes próprios (ex.: dentro de um <Controller>), passe uma função:
// {(props) => <Componente {...props} />}, que recebe { id, aria-* }.
export function Campo({ label, erro, children, className = "" }) {
  const id = useId();
  const idErro = `${id}-erro`;
  const propsDoCampo = {
    id,
    "aria-invalid": erro ? true : undefined,
    "aria-describedby": erro ? idErro : undefined,
  };
  const campo =
    typeof children === "function"
      ? children(propsDoCampo)
      : cloneElement(children, {
          ...propsDoCampo,
          className: `${children.props.className ?? ""} ${erro ? CLASSE_DE_ERRO : ""}`,
        });

  return (
    <div className={className}>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      {campo}
      {erro && (
        <p id={idErro} className="mt-1 text-xs text-rose-600">
          {erro}
        </p>
      )}
    </div>
  );
}
