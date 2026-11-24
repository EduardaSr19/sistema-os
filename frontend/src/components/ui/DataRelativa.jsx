import { dataHora, tempoRelativo } from "../../lib/formatos.js";

// Mostra "há 3 dias"; a data exata aparece ao passar o mouse (title)
// e fica no atributo dateTime para leitores de tela.
export function DataRelativa({ valor, className = "" }) {
  return (
    <time dateTime={valor} title={dataHora(valor)} className={className}>
      {tempoRelativo(valor)}
    </time>
  );
}
