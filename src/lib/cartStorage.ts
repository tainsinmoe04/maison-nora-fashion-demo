import { brandConfig } from "@/lib/brand.config";

export type StoredCartLine = {
  productId: string;
  quantity: number;
  variantId?: string;
  variantLabel?: string;
};

export const CART_STORAGE_KEY = `cart:${brandConfig.storeId}:demo`;
export const LANGUAGE_STORAGE_KEY = `${brandConfig.storagePrefix}-language`;

export function readStoredCart(value: string | null): StoredCartLine[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((line): StoredCartLine[] => {
      const productId = typeof line?.productId === "string" ? line.productId : "";
      const quantity = Number(line?.quantity);
      const variantId = typeof line?.variantId === "string" && line.variantId.trim() ? line.variantId.trim() : undefined;
      const variantLabel = typeof line?.variantLabel === "string" && line.variantLabel.trim() ? line.variantLabel.trim() : undefined;
      return productId && Number.isInteger(quantity) && quantity > 0
        ? [{ productId, quantity, ...(variantId ? { variantId } : {}), ...(variantLabel ? { variantLabel } : {}) }]
        : [];
    });
  } catch {
    return [];
  }
}
