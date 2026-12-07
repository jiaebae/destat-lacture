import { appChain } from "~/lib/chain";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

export function uploadMessage(txHash: string, imageHash: string, factory: string) {
  return `DESTAT survey image upload\nChain: ${appChain.id}\nFactory: ${factory.toLowerCase()}\nTransaction: ${txHash.toLowerCase()}\nImage SHA-256: ${imageHash}`;
}
