import { espelharAuthUsers } from "./auth-users-remoto";

/** Antes dos testes: no CI, `auth.users` da API passa a ser o do Supabase local (ver auth-users-remoto). */
export default function globalSetup(): void {
  espelharAuthUsers();
}
