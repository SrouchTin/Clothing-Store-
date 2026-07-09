import type { Category } from './category';

export type ProductStatus = 'active' | 'inactive' | 'draft';

export type ProductImage = {
  id: number;
  product_id: number;
  image_url: string;
  is_primary: boolean;
};

export type Inventory = {
  id: number;
  product_variant_id: number;
  stock_quantity: number;
};

export type ProductVariant = {
  id: number;
  product_id: number;
  sku: string;
  size: string | null;
  color: string | null;
  price: number;
  inventory: Inventory | null;
};

export type Product = {
  id: number;
  category_id: number;
  name: string;
  slug: string;
  description: string | null;
  base_price: number;
  status: ProductStatus;
  category: Category | null;
  variants: ProductVariant[];
  images: ProductImage[];
  created_at?: string;
  updated_at?: string;
};

export type WishlistItem = {
  id: number;
  user_id: number;
  product_id: number;
  product: Product;
  created_at?: string;
};