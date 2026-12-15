"use client";

import type { EnderecoResposta } from "@leguele/shared";
import { useRouter } from "next/navigation";
import { buscarCepAction, salvarEnderecoAction } from "@/app/(loja)/conta/enderecos/actions";
import { FormularioDeEndereco } from "./formulario-de-endereco";

/** Edita um endereço com o mesmo formulário do novo; salvar ou cancelar volta para Meus endereços. */
export function EditarEndereco({ endereco }: { endereco: EnderecoResposta }) {
  const roteador = useRouter();
  return (
    <FormularioDeEndereco
      buscarCep={buscarCepAction}
      salvar={(entrada, { principal }) => salvarEnderecoAction(entrada, endereco.id, principal)}
      aoSalvar={({ foraDaArea }) =>
        roteador.push(foraDaArea ? "/conta/enderecos?aviso=fora-da-area" : "/conta/enderecos")
      }
      aoCancelar={() => roteador.push("/conta/enderecos")}
      inicial={endereco}
    />
  );
}
