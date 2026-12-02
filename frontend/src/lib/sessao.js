// A sessão na tela segue as regras da API (backend/src/lib/sessao.js): a API informa
// quanto falta para a sessão vencer e quanto tempo parada ela aguenta, e a tela sai
// sozinha no mesmo momento, em vez de continuar mostrando dados até a próxima ação.

const MINUTO_MS = 60 * 1000;

// Último uso (mouse, teclado, toque), compartilhado entre as abas:
// quem usa o sistema numa aba mantém as outras abertas também.
const CHAVE_ULTIMO_USO = "os.ultimoUso";
// Por que a sessão terminou, para a tela de login explicar.
// Compartilhado entre as abas: todas saem juntas.
const CHAVE_MOTIVO_DA_SAIDA = "os.motivoDaSaida";

export const MENSAGENS_DE_SAIDA = {
  expirada: "Sua sessão expirou. Entre novamente.",
  inativa: "Sua sessão expirou por inatividade. Entre novamente.",
};

// O armazenamento do navegador pode estar bloqueado (ex.: modo privado restrito):
// nesse caso a tela não sai sozinha, mas a API continua encerrando a sessão.
function ler(chave) {
  try {
    return localStorage.getItem(chave);
  } catch {
    return null;
  }
}

function gravar(chave, valor) {
  try {
    if (valor === null) localStorage.removeItem(chave);
    else localStorage.setItem(chave, valor);
  } catch {
    // Sem armazenamento: segue sem guardar.
  }
}

export function registrarUso(agora = Date.now()) {
  gravar(CHAVE_ULTIMO_USO, String(agora));
}

export function ultimoUso() {
  const valor = Number(ler(CHAVE_ULTIMO_USO));
  return valor > 0 ? valor : Date.now();
}

// Converte o que a API informa em horários deste aparelho.
export function prazosDaSessao({ segundosParaExpirar, inatividadeMinutos }, agora = Date.now()) {
  return {
    expiraEm: agora + segundosParaExpirar * 1000,
    inatividadeMs: inatividadeMinutos * MINUTO_MS,
  };
}

// Mensagem de saída, ou null se a sessão ainda vale.
export function motivoParaSair(prazos, agora = Date.now(), usadoEm = ultimoUso()) {
  if (agora >= prazos.expiraEm) return MENSAGENS_DE_SAIDA.expirada;
  if (agora - usadoEm >= prazos.inatividadeMs) return MENSAGENS_DE_SAIDA.inativa;
  return null;
}

export function guardarMotivoDaSaida(motivo) {
  gravar(CHAVE_MOTIVO_DA_SAIDA, motivo || null);
}

export function lerMotivoDaSaida() {
  return ler(CHAVE_MOTIVO_DA_SAIDA);
}

export function limparMotivoDaSaida() {
  gravar(CHAVE_MOTIVO_DA_SAIDA, null);
}
