import type { OrderDetailRow } from "../../order/domain/order-reader.js";

/** O que a cópia dos dados da conta lê além do perfil. */
export interface AccountData {
  addresses: {
    id: string;
    nickname: string | null;
    zip: string;
    street: string;
    number: string;
    complement: string | null;
    district: string;
    city: string;
    state: string;
    isDefault: boolean;
  }[];
  fridgeItems: { beerId: string; beerName: string; quantity: number }[];
  /** Todos os pedidos da conta, do mais recente ao mais antigo, no formato de leitura do cliente. */
  orders: OrderDetailRow[];
}

/** Porta de leitura da cópia: só dados do dono, nunca de outra conta. */
export interface AccountDataReader {
  read(ownerId: string): Promise<AccountData>;
}
