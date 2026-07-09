// ─── NTTI Shop — Customer Types ───────────────────────────────────────────────

export interface CustomerAddress {
  id: number;
  label: string;
  full_name: string;
  phone: string;
  address_line: string;
  city: string;
  province: string;
  is_default: boolean;
}

export interface CustomerOrder {
  id: number;
  order_number?: string;
  total_amount: number;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  created_at: string;
}

export interface Customer {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: string;
  email_verified_at: string | null;
  created_at: string;
  updated_at: string;
  addresses?: CustomerAddress[];
  orders?: CustomerOrder[];
  orders_count?: number;
  total_spent?: number;
}