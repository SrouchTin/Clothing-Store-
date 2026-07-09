// ─── NTTI Shop — Payment Types ───────────────────────────────────────────────
// Matches PaymentController->index() response exactly:
// id, order_id, customer, payment_method, transaction_id, amount, status, created_at

export type PaymentStatus = 'paid' | 'pending' | 'failed' | 'refunded';

export interface Payment {
  id: number;
  order_id: number;
  customer: string;          
  payment_method: string;     
  transaction_id: string | null;
  amount: number;
  status: PaymentStatus;
  created_at: string;
}

// Used by GET /Payments/Order/{orderId} (customer-facing route)
export interface PaymentDetail {
  id: number;
  order_id: number;
  payment_method: string;
  transaction_id: string | null;
  amount: number;
  status: PaymentStatus;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}