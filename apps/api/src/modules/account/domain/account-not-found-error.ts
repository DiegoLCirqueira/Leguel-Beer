/**
 * O token ainda vale, mas a conta não existe mais no provedor de autenticação (foi excluída, por
 * exemplo a pedido do titular). O token só expira sozinho; sem esta recusa, ele recriaria o perfil.
 */
export class AccountNotFoundError extends Error {
  constructor() {
    super("Esta conta não existe mais.");
    this.name = "AccountNotFoundError";
  }
}
