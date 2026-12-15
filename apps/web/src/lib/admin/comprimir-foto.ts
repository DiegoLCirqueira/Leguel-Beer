import { FOTO_TAMANHO_MAXIMO_BYTES } from "@leguele/shared";

const LADO_MAXIMO = 600;

const paraBlob = (canvas: HTMLCanvasElement, qualidade: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", qualidade));

/**
 * Converte a foto para WebP no navegador, baixando a qualidade e depois o tamanho até caber em 40 KB
 * (o que a API aceita). Devolve `undefined` se nem a menor versão couber ou se o navegador não lê a imagem.
 */
export async function comprimirFotoParaWebp(arquivo: File): Promise<File | undefined> {
  let imagem: ImageBitmap;
  try {
    imagem = await createImageBitmap(arquivo);
  } catch {
    return undefined;
  }
  let escala = Math.min(1, LADO_MAXIMO / Math.max(imagem.width, imagem.height));
  for (let tentativa = 0; tentativa < 5; tentativa += 1) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(imagem.width * escala));
    canvas.height = Math.max(1, Math.round(imagem.height * escala));
    canvas.getContext("2d")?.drawImage(imagem, 0, 0, canvas.width, canvas.height);
    for (const qualidade of [0.85, 0.7, 0.55, 0.4, 0.3]) {
      const blob = await paraBlob(canvas, qualidade);
      if (blob && blob.type === "image/webp" && blob.size <= FOTO_TAMANHO_MAXIMO_BYTES) {
        return new File([blob], "foto.webp", { type: "image/webp" });
      }
    }
    escala *= 0.75;
  }
  return undefined;
}
