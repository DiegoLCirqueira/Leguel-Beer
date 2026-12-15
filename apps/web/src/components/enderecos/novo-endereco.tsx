"use client";

import { useRouter } from "next/navigation";
import { buscarCepAction, salvarEnderecoAction } from "@/app/(loja)/conta/enderecos/actions";
import { FormularioDeEndereco } from "./formulario-de-endereco";

/** Liga o formulário às ações do servidor; salvar ou cancelar volta para Meus endereços. */
export function NovoEndereco({ primeiro = false }: { primeiro?: boolean }) {
  const roteador = useRouter();
  const voltar = () => roteador.push("/conta/enderecos");
  return (
    <FormularioDeEndereco
      buscarCep={buscarCepAction}
      salvar={(entrada, { principal }) => salvarEnderecoAction(entrada, undefined, principal)}
      aoSalvar={({ foraDaArea }) =>
        roteador.push(foraDaArea ? "/conta/enderecos?aviso=fora-da-area" : "/conta/enderecos")
      }
      aoCancelar={voltar}
      primeiro={primeiro}
    />
  );
}
