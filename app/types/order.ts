import type { Address } from './user';

export type OrderStatus =
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'canceled';

export type PaymentStatus = 'pending' | 'completed' | 'failed';

export type OrderItem = {
  id: number;
  order_id: number;
  product_variant_id: number;
  quantity: number;
  price: number;
  variant?: {
    sku: string;
    size: string | null;
    color: string | null;
    product?: {
      id: number;
      name: string;
      images: { image_url: string; is_primary: boolean }[];
    };
  };
};

export type Payment = {
  id: number;
  order_id: number;
  payment_method: string;
  transaction_id: string | null;
  amount: number;
  status: PaymentStatus;
  payload?: any;
  created_at?: string;
};

export type Order = {
  id: number;
  user_id: number;
  address_id: number;
  order_number: string;
  total_amount: number;
  status: OrderStatus;
  note: string | null;
  address?: Address;
  items: OrderItem[];
  payment?: Payment;
  created_at?: string;
  updated_at?: string;
};