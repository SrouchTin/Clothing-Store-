// ─── NTTI Shop — Cart Types ───────────────────────────────────────────────────

export interface CartProduct {
  id: number;
  name: string;
  base_price: number;
  images?: { image_url: string; is_primary: boolean }[];
}

export interface CartVariant {
  id: number;
  sku: string;
  size: string | null;
  color: string | null;
  price: number;
}

export interface CartItem {
  id: number;
  cart_id: number;
  product_variant_id: number;
  quantity: number;
  subtotal: number;
  product?: CartProduct;
  variant?: CartVariant;
}

export interface Cart {
  id: number;
  user_id: number;
  items: CartItem[];
  total: number;
  user?: {
    id: number;
    name: string;
    email: string;
  };
}