import { ChevronRight, LifeBuoy, ShieldCheck } from "lucide-react";
import Link from "next/link";

const ATALHOS = [
  { href: "/conta/seguranca", rotulo: "Segurança", Icone: ShieldCheck },
  { href: "/conta/suporte", rotulo: "Suporte", Icone: LifeBuoy },
];

/** As duas linhas da Conta: Segurança (trocar a senha) e Suporte (e-mail de contato). */
export function AtalhosDeAjuda() {
  return (
    <ul className="flex flex-col gap-3">
      {ATALHOS.map(({ href, rotulo, Icone }) => (
        <li key={href}>
          <Link
            href={href}
            className="flex min-h-14 items-center gap-3 rounded-3xl border-2 border-primaria/80 bg-superficie/60 px-4 font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria"
          >
            <Icone aria-hidden="true" className="size-6 shrink-0 text-primaria" />
            <span className="flex-1">{rotulo}</span>
            <ChevronRight aria-hidden="true" className="size-6 shrink-0 text-primaria" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
