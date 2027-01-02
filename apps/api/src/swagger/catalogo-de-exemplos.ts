import { EXEMPLOS_DO_CATALOGO } from "../modules/catalog/presentation/swagger-examples.js";
import { EXEMPLOS_DO_PEDIDO } from "../modules/order/presentation/swagger-examples.js";
import type { CatalogoDeExemplos } from "./exemplos.js";

/** Um arquivo de exemplos por módulo, junto do controller; aqui só a soma. */
export const CATALOGO_DE_EXEMPLOS: CatalogoDeExemplos = {
  ...EXEMPLOS_DO_CATALOGO,
  ...EXEMPLOS_DO_PEDIDO,
};
