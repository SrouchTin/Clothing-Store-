import type { ProductVariant } from './product';

export type CartItem = {
  id: number;
  cart_id: number;
  product_variant_id: number;
  quantity: number;
  price?: number;
  variant: ProductVariant & {
    product?: {
      id: number;
      name: string;
      images: { image_url: string; is_primary: boolean }[];
    };
  };
  created_at?: string;
};

export type Cart = {
  id: number;
  user_id: number;
  items: CartItem[];
  created_at?: string;
  updated_at?: string;
};