export type PaymentMethod = 'COD' | 'KHQR' | 'ABA';
export type PaymentStatus = 'pending' | 'completed' | 'failed';

export type Payment = {
  id: number;
  order_id: number;
  payment_method: PaymentMethod;
  transaction_id: string | null;
  amount: number;
  status: PaymentStatus;
  payload?: any;
  created_at?: string;
};