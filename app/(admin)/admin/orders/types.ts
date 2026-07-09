// ─── NTTI Shop — Order Types ──────────────────────────────────────────────────

export type OrderStatus = 'pending' | 'processing' | 'completed' | 'cancelled';

export interface OrderItem {
  id: number;
  product_id: number;
  variant_id: number;
  quantity: number;
  unit_price: number;
  subtotal: number;
  product?: {
    id: number;
    name: string;
    images?: { image_url: string; is_primary: boolean }[];
  };
  variant?: {
    id: number;
    sku: string;
    size: string | null;
    color: string | null;
  };
}

export interface OrderAddress {
  full_name: string;
  phone: string;
  address_line: string;
  city: string;
  province: string;
}

export interface Payment {
  id: number;
  method: string;
  status: string;
  amount: number;
  paid_at: string | null;
}

export interface OrderCustomer {
  id: number;
  name: string;
  email: string;
  phone?: string;
}

export interface Order {
  id: number;
  order_number?: string;
  user_id: number;
  status: OrderStatus;
  total_amount: number;
  notes?: string;
  tracking_number?: string;
  shipping_address?: OrderAddress;
  created_at: string;
  updated_at: string;
  user?: OrderCustomer;
  items?: OrderItem[];
  payment?: Payment;
}

export interface UpdateStatusPayload {
  status: OrderStatus;
}

export interface UpdateTrackingPayload {
  tracking_number: string;
}