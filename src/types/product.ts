export type Language = "en" | "mm";

export type Category = {
  value: string;
  en: string;
  mm: string;
};

export type ProductVariant = {
  id: string;
  label: string;
  priceDelta: number;
  stock?: number;
};

export type Product = {
  id: string;
  name: string;
  price: number;
  stock: number;
  volume: string;
  category: string;
  tags: string[];
  image_url: string;
  rating: number;
  review_count: number;
  is_new: boolean;
  benefits: string[];
  ingredients: string[];
  description: string;
  sale_price?: number | null;
  variants?: ProductVariant[];
};
