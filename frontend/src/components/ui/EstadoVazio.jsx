// Lista sem itens: ícone, explicação e, quando faz sentido, a ação que resolve
// (ex.: "Nenhuma ordem ainda" + botão "Nova ordem").
// `icone` é um componente do lucide-react; `acao` é um botão ou link pronto.
export function EstadoVazio({ icone: Icone, titulo, descricao, acao }) {
  return (
    <div className="flex flex-col items-center px-5 py-10 text-center">
      {Icone && (
        <span className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-marca-50 text-marca-600">
          <Icone className="h-6 w-6" aria-hidden="true" />
        </span>
      )}
      <p className="font-medium text-slate-900">{titulo}</p>
      {descricao && <p className="mt-1 max-w-sm text-sm text-slate-500">{descricao}</p>}
      {acao && <div className="mt-4">{acao}</div>}
    </div>
  );
}
