"use client";

import type { EnderecoResposta } from "@leguele/shared";
import { useRouter } from "next/navigation";
import { buscarCepAction, salvarEnderecoAction } from "@/app/(loja)/conta/enderecos/actions";
import { destinoDepoisDeSalvar } from "@/lib/enderecos/destino-depois-de-salvar";
import { FormularioDeEndereco } from "./formulario-de-endereco";

/** Edita um endereço com o mesmo formulário do novo; salvar ou cancelar volta para Meus endereços. */
export function EditarEndereco({ endereco }: { endereco: EnderecoResposta }) {
  const roteador = useRouter();
  return (
    <FormularioDeEndereco
      buscarCep={buscarCepAction}
      salvar={(entrada, { principal }) => salvarEnderecoAction(entrada, endereco.id, principal)}
      aoSalvar={(resultado) => roteador.push(destinoDepoisDeSalvar(resultado))}
      aoCancelar={() => roteador.push("/conta/enderecos")}
      inicial={endereco}
    />
  );
}
