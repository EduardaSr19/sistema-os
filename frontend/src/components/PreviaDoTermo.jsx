import { MARCADOR_GARANTIA, aplicarPrazo } from "../lib/termoGarantia.js";

// Ajuda abaixo do campo "Termo de garantia": explica o marcador e mostra
// como o texto sai no comprovante com o prazo informado.
export function PreviaDoTermo({ termo, meses }) {
  const prazo = Number.isInteger(Number(meses)) ? Number(meses) : 0;
  const usaMarcador = termo?.includes(MARCADOR_GARANTIA);

  return (
    <div className="mt-1 space-y-1 text-xs text-slate-500">
      <p>
        Escreva <code className="rounded bg-slate-100 px-1">{MARCADOR_GARANTIA}</code> onde o prazo
        deve aparecer: ele acompanha o campo de meses.
      </p>
      {usaMarcador && (
        <p>
          <span className="font-semibold">No comprovante:</span> {aplicarPrazo(termo, prazo)}
        </p>
      )}
    </div>
  );
}
