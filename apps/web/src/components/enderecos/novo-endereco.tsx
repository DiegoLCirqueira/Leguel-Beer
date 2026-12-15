"use client";

import { useRouter } from "next/navigation";
import { buscarCepAction, salvarEnderecoAction } from "@/app/(loja)/conta/enderecos/actions";
import { destinoDepoisDeSalvar } from "@/lib/enderecos/destino-depois-de-salvar";
import { FormularioDeEndereco } from "./formulario-de-endereco";

/** Liga o formulário às ações do servidor; salvar ou cancelar volta para Meus endereços. */
export function NovoEndereco({ primeiro = false }: { primeiro?: boolean }) {
  const roteador = useRouter();
  const voltar = () => roteador.push("/conta/enderecos");
  return (
    <FormularioDeEndereco
      buscarCep={buscarCepAction}
      salvar={(entrada, { principal }) => salvarEnderecoAction(entrada, undefined, principal)}
      aoSalvar={(resultado) => roteador.push(destinoDepoisDeSalvar(resultado))}
      aoCancelar={voltar}
      primeiro={primeiro}
    />
  );
}
