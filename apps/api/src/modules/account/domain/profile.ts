import type { Role } from "./role.js";

/** Aceite dos Termos de Uso e da Política de Privacidade: data pelo relógio da API e versões em vigor. */
export interface TermsAcceptance {
  termosVersao: string;
  privacidadeVersao: string;
  aceitoEm: Date;
}

/** Perfil completo da conta: o que o cadastro coleta, a data de nascimento, o papel e o aceite dos termos. */
export interface Profile {
  id: string;
  email: string;
  nome: string;
  /** Só os dígitos, ou null: o cadastro não pede, ele entra em Dados pessoais. */
  telefone: string | null;
  /** "AAAA-MM-DD", ou null enquanto o cliente não informou. */
  dataNascimento: string | null;
  role: Role;
  aceite: TermsAcceptance;
}
