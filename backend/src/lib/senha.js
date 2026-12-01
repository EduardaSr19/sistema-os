import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";

// Regras de senha num lugar só: cadastro de usuário, troca e redefinição.
export const CUSTO_BCRYPT = 12;

export const senhaSchema = z.string().min(6, "A senha precisa ter pelo menos 6 caracteres.");

export function criptografarSenha(senha) {
  return bcrypt.hash(senha, CUSTO_BCRYPT);
}

export function conferirSenha(senha, hash) {
  return bcrypt.compare(senha, hash);
}

// Sem caracteres que se confundem ao ditar ou copiar à mão (0/O, 1/l/I).
const ALFABETO = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// Senha temporária para o admin passar ao usuário. randomInt usa o gerador
// criptográfico do Node (Math.random seria previsível).
export function gerarSenhaTemporaria(tamanho = 10) {
  return Array.from({ length: tamanho }, () => ALFABETO[randomInt(ALFABETO.length)]).join("");
}
