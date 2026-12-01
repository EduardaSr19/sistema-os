// O termo de garantia é guardado com o marcador {garantia}, trocado pelo prazo
// da OS na hora de mostrar: "{garantia} de garantia..." vira "6 meses de garantia...".
// Assim o texto acompanha o campo "Garantia (meses)" em vez de ter o prazo fixo.
// Cópia em frontend/src/lib/termoGarantia.js (o teste de consistência confere).
export const MARCADOR_GARANTIA = "{garantia}";

export function textoDoPrazo(meses) {
  return meses === 1 ? "1 mês" : `${meses} meses`;
}

export function aplicarPrazo(termo, meses) {
  return termo.replaceAll(MARCADOR_GARANTIA, textoDoPrazo(meses));
}
