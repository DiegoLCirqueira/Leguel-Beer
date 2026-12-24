/** Porta: o provedor de autenticação confirma, no servidor, o estado da conta (não o token, que é do usuário). */
export interface EmailConfirmation {
  isConfirmed(userId: string): Promise<boolean>;
  /** A conta ainda existe no Auth (confirmada ou não); falso depois de excluída. */
  exists(userId: string): Promise<boolean>;
}
