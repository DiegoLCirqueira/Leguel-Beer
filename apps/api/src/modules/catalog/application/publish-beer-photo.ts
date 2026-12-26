import { ehWebp, FOTO_TAMANHO_MAXIMO_BYTES } from "@leguele/shared";
import type { AdminBeer, AdminBeerRepository } from "../domain/admin-beer.js";
import {
  InvalidPhotoError,
  PhotoPathInvalidError,
  type PhotoStorage,
  type PhotoUploadRepository,
} from "../domain/beer-photo.js";

export interface PublishBeerPhotoInput {
  beerId: string;
  adminId: string;
  /** Token da sessão do admin: o armazenamento confere o papel pela política, não pela API. */
  token: string;
  path: string;
}

/** Publica a foto enviada: confere, copia para o bucket público, apaga o envio e grava o endereço. */
export class PublishBeerPhoto {
  constructor(
    private readonly beers: AdminBeerRepository,
    private readonly uploads: PhotoUploadRepository,
    private readonly storage: PhotoStorage,
    private readonly now: () => Date,
    private readonly newName: () => string,
    /** A limpeza do envio é best-effort: se falhar, o erro vai para cá (o log guarda só o tipo). */
    private readonly onCleanupFailure: (error: unknown) => void = () => undefined,
  ) {}

  /** `null` se a cerveja não existe (o caminho não é gasto). */
  async execute(input: PublishBeerPhotoInput): Promise<AdminBeer | null> {
    if (!(await this.beers.find(input.beerId))) return null;
    // Um caminho vale uma vez, para o admin que o recebeu, dentro dos 10 minutos.
    // O consumo vem ANTES de qualquer chamada ao armazenamento: caminho de outro admin, vencido ou já usado
    // é recusado (PHOTO_PATH_INVALID) sem gastar rede nem usar o token do admin num arquivo que não é dele,
    // e o UPDATE atômico decide a corrida entre dois envios do mesmo caminho. Ler antes de consumir
    // (read -> consume -> publish) também seria atômico e pouparia o caminho se o Storage caísse na
    // leitura, mas a leitura passaria a vir antes da validação do caminho: o erro de um caminho inválido
    // viraria INVALID_PHOTO e cada tentativa gastaria um download. Se o Storage cair depois do consumo
    // (503), o caminho já foi gasto e o admin envia a foto de novo (40 KB).
    if (!(await this.uploads.consume(input.path, input.adminId, this.now()))) {
      throw new PhotoPathInvalidError();
    }

    const bytes = await this.storage.readUpload(input.path, input.token, FOTO_TAMANHO_MAXIMO_BYTES);
    if (!bytes) throw new InvalidPhotoError();
    // Acima do teto o armazenamento recusa pelo Content-Length, sem baixar; os bytes decidem o resto.
    if (bytes === "too-large" || bytes.length > FOTO_TAMANHO_MAXIMO_BYTES || !ehWebp(bytes)) {
      // A foto é inválida, e é isso que o admin precisa ouvir: apagar o envio é limpeza e, se o Storage
      // falhar agora, o INVALID_PHOTO não vira 503 (o arquivo sobra no bucket privado até uma limpeza).
      await this.cleanUpload(input);
      throw new InvalidPhotoError();
    }

    const url = await this.storage.publish(`${this.newName()}.webp`, bytes, input.token);
    // A foto pública já existe: apagar o envio é limpeza. Se falhar, a cerveja ainda recebe a imagem (o
    // envio sobra no bucket privado (~40 KB) até uma limpeza); derrubar o pedido aqui deixaria um arquivo público órfão.
    await this.cleanUpload(input);
    return this.beers.setImage(input.beerId, url);
  }

  /** Apaga o envio do bucket privado sem nunca lançar: a falha vai para onCleanupFailure. */
  private async cleanUpload(input: PublishBeerPhotoInput): Promise<void> {
    try {
      await this.storage.deleteUpload(input.path, input.token);
    } catch (error) {
      this.onCleanupFailure(error);
    }
  }
}
