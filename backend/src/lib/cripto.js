import crypto from "node:crypto";
import { env } from "./env.js";

// Criptografia simétrica (AES-256-GCM) para dados sensíveis guardados no banco,
// como a senha do aparelho. O GCM também detecta se o valor foi adulterado.
// Formato gravado: "v1:<iv>:<tag>:<conteúdo>", cada parte em base64.
const ALGORITMO = "aes-256-gcm";
const PREFIXO = "v1:";

// O tamanho da chave (32 bytes) já é validado em env.js.
const chave = Buffer.from(env.CHAVE_CRIPTOGRAFIA, "base64");

export function estaCifrado(valor) {
  return typeof valor === "string" && valor.startsWith(PREFIXO);
}

export function cifrar(texto) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITMO, chave, iv);
  const conteudo = Buffer.concat([cipher.update(texto, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return PREFIXO + [iv, tag, conteudo].map((parte) => parte.toString("base64")).join(":");
}

// Valores gravados antes da criptografia existir são devolvidos como estão.
export function decifrar(valor) {
  if (!estaCifrado(valor)) return valor;
  const [iv, tag, conteudo] = valor
    .slice(PREFIXO.length)
    .split(":")
    .map((parte) => Buffer.from(parte, "base64"));
  const decipher = crypto.createDecipheriv(ALGORITMO, chave, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(conteudo), decipher.final()]).toString("utf8");
}
