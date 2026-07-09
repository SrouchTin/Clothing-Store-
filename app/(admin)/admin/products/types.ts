// ─── NTTI Shop — Shared Types ─────────────────────────────────────────────────

export type ProductStatus = 'active' | 'inactive' | 'draft';

export interface Category {
  id: number;
  name: string;
  slug: string;
}

export interface Inventory {
  id: number;
  product_variant_id: number;
  stock_quantity: number;
}

export interface ProductVariant {
  id: number;
  product_id: number;
  sku: string;
  size: string | null;
  color: string | null;
  price: number;
  inventory: Inventory | null;
}

export interface ProductImage {
  id: number;
  product_id: number;
  image_url: string;
  is_primary: boolean;
}

export interface Product {
  id: number;
  category_id: number;
  name: string;
  slug: string;
  description: string | null;
  base_price: number;
  status: ProductStatus;
  created_at: string;
  updated_at: string;
  category: Category | null;
  variants: ProductVariant[];
  images: ProductImage[];
}

export interface VariantForm {
  sku: string;
  size: string;
  color: string;
  price: string;
  stock: string;
}

export interface ProductForm {
  category_id: string;
  name: string;
  description: string;
  base_price: string;
  status: ProductStatus;
  variants: VariantForm[];
  images: File[];
}