import { brandConfig } from "@/lib/brand.config";
import type { Language } from "@/types/product";

export function formatMMK(value: number) {
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(value))} ${brandConfig.currency}`;
}

export function categoryLabel(value: string, language: Language) {
  const category = brandConfig.categories.find((item) => item.value === value);
  return category ? category[language] : value;
}
