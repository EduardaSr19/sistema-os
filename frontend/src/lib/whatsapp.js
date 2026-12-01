import { moeda } from "./formatos.js";
import { STATUS_CONFIG } from "./status.js";

const DDI_BRASIL = "55";

// O telefone do cliente é digitado livremente ("(11) 99999-0000", "011 9999-0000"...).
// O wa.me exige só dígitos com o código do país: devolve isso, ou null se não der
// para montar um número brasileiro válido (DDD + 8 ou 9 dígitos).
export function numeroParaWhatsApp(telefone) {
  const digitos = String(telefone ?? "")
    .replace(/\D/g, "")
    .replace(/^0+/, ""); // zero de operadora/interurbano: "011..." vira "11..."
  if (digitos.length === 10 || digitos.length === 11) return DDI_BRASIL + digitos;
  if (digitos.startsWith(DDI_BRASIL) && (digitos.length === 12 || digitos.length === 13)) {
    return digitos;
  }
  return null;
}

const primeiroNome = (nome) => String(nome ?? "").trim().split(/\s+/)[0];

// Texto do aviso de acordo com o status da OS.
function corpoDaMensagem(ordem) {
  const os = `sua OS #${ordem.numero}`;
  switch (ordem.status) {
    case "CONCLUIDA": {
      const valor = Number(ordem.valorTotal) > 0 ? ` Valor: ${moeda(ordem.valorTotal)}.` : "";
      return `${os} está pronta para retirada.${valor}`;
    }
    case "AGUARDANDO_APROVACAO":
      return `o orçamento da ${os} está pronto e aguarda a sua aprovação.`;
    case "ENTREGUE":
      return `${os} foi entregue. Obrigado pela confiança!`;
    default:
      return `${os} está com o status "${STATUS_CONFIG[ordem.status].label}".`;
  }
}

// Ex.: "Olá João, sua OS #123 está pronta para retirada.\n\nLoja do Zé"
export function mensagemDaOrdem(ordem, nomeDaLoja) {
  const assinatura = nomeDaLoja ? `\n\n${nomeDaLoja}` : "";
  return `Olá ${primeiroNome(ordem.cliente?.nome)}, ${corpoDaMensagem(ordem)}${assinatura}`;
}

// Link que abre a conversa com a mensagem já escrita (o envio é feito pela pessoa).
export function linkWhatsApp(telefone, mensagem) {
  const numero = numeroParaWhatsApp(telefone);
  if (!numero) return null;
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;
}
