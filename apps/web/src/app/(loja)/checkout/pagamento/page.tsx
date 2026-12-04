import { redirect } from "next/navigation";

/** Rota antiga da etapa Pagamento: o checkout é uma página só. */
export default function Pagamento(): never {
  redirect("/checkout");
}
