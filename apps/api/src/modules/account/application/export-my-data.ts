import { VERSAO_DA_EXPORTACAO, type ExportacaoDeDados } from "@leguele/shared";
import { NotFoundError } from "../../../common/errors/not-found-error.js";
import { orderDetailResponse } from "../../order/application/order-detail-response.js";
import type { AccountDataReader } from "../domain/account-data-reader.js";
import type { ProfileRepository } from "../domain/profile-repository.js";

/** Cópia dos dados da própria conta (LB-23): perfil, endereços, Geladeira e pedidos. */
export class ExportMyData {
  constructor(
    private readonly profiles: ProfileRepository,
    private readonly reader: AccountDataReader,
    private readonly now: () => Date,
  ) {}

  async execute(ownerId: string): Promise<ExportacaoDeDados> {
    const profile = await this.profiles.findProfile(ownerId);
    if (!profile) throw new NotFoundError();
    const data = await this.reader.read(ownerId);
    return {
      versao: VERSAO_DA_EXPORTACAO,
      geradoEm: this.now().toISOString(),
      conta: {
        id: profile.id,
        email: profile.email,
        nome: profile.nome,
        telefone: profile.telefone,
        dataNascimento: profile.dataNascimento,
        papel: profile.role === "admin" ? "admin" : "cliente",
        aceite: {
          termosVersao: profile.aceite.termosVersao,
          privacidadeVersao: profile.aceite.privacidadeVersao,
          aceitoEm: profile.aceite.aceitoEm.toISOString(),
        },
      },
      enderecos: data.addresses.map((address) => ({
        id: address.id,
        ...(address.nickname ? { apelido: address.nickname } : {}),
        cep: address.zip,
        rua: address.street,
        numero: address.number,
        ...(address.complement ? { complemento: address.complement } : {}),
        bairro: address.district,
        cidade: address.city,
        uf: "AL" as const,
        padrao: address.isDefault,
      })),
      geladeira: {
        itens: data.fridgeItems.map((item) => ({
          cervejaId: item.beerId,
          nome: item.beerName,
          quantidade: item.quantity,
        })),
      },
      pedidos: data.orders.map(orderDetailResponse),
    };
  }
}
