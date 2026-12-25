import { AccountNotFoundError } from "../domain/account-not-found-error.js";
import type { EmailConfirmation } from "../domain/email-confirmation.js";
import type { LegalVersions } from "../domain/legal-versions.js";
import type { Profile } from "../domain/profile.js";
import type { ProfileRepository } from "../domain/profile-repository.js";
import type { AuthenticatedUser } from "../domain/token-verifier.js";

export interface CreateProfileInput {
  /** Conta autenticada: id e e-mail vêm do token, nunca do corpo. */
  user: AuthenticatedUser;
  nome: string;
  /** "AAAA-MM-DD", de maior de 18 anos (a API recusa antes). */
  dataNascimento: string;
  aceite: true;
}

export interface CreateProfileOptions {
  now: () => Date;
  legal: LegalVersions;
  /** E-mail da conta admin (ADMIN_EMAIL); sem ele ninguém vira admin por aqui. */
  adminEmail: string | undefined;
}

export class CreateProfile {
  constructor(
    private readonly profiles: ProfileRepository,
    private readonly confirmation: EmailConfirmation,
    private readonly options: CreateProfileOptions,
  ) {}

  /** Idempotente: se o perfil já existe, devolve o existente sem alterar nada. */
  async execute(input: CreateProfileInput): Promise<{ profile: Profile; created: boolean }> {
    // Token válido não basta: a conta excluída do Auth não pode recriar o perfil até o token expirar.
    if (!(await this.confirmation.exists(input.user.id))) throw new AccountNotFoundError();
    const email = input.user.email.trim().toLowerCase();
    const adminEmail = this.options.adminEmail?.trim().toLowerCase();
    // Admin só com o e-mail confirmado segundo o servidor (auth.users): sem isso, quem cadastrasse o
    // e-mail do admin viraria admin. A prova não vem do token, cujo user_metadata o usuário edita.
    const isAdmin =
      !!adminEmail && email === adminEmail && (await this.confirmation.isConfirmed(input.user.id));
    return this.profiles.createProfile({
      id: input.user.id,
      email,
      nome: input.nome,
      telefone: null,
      dataNascimento: input.dataNascimento,
      role: isAdmin ? "admin" : "customer",
      aceite: { ...this.options.legal, aceitoEm: this.options.now() },
    });
  }
}
