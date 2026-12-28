import type { RespostaTrocaDeSenha } from "@/app/(conta)/conta/seguranca/actions";

export function FormularioDeSenha(_props: {
  trocar: (dados: {
    senhaAtual: string;
    senha: string;
    confirmacao: string;
  }) => Promise<RespostaTrocaDeSenha>;
}) {
  return null;
}
