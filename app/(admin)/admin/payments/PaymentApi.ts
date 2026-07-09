// ─── NTTI Shop — Payment API ──────────────────────────────────────────────────
import api from '@/app/lib/axios';
import type { Payment, PaymentDetail } from './types';

function normalizePayment(p: any): Payment {
  return {
    id:             Number(p.id),
    order_id:       Number(p.order_id),
    customer:       p.customer ?? '—',
    payment_method: p.payment_method ?? '—',
    transaction_id: p.transaction_id ?? null,
    amount:         Number(p.amount) || 0,
    status:         p.status ?? 'pending',
    created_at:     p.created_at ?? '',
  };
}

export async function fetchPayments(): Promise<Payment[]> {
  const res = await api.get('/Admin/Payments');
  return (res.data as any[]).map(normalizePayment);
}

export async function fetchPaymentByOrder(orderId: number): Promise<PaymentDetail> {
  const res = await api.get(`/Payments/Order/${orderId}`);
  return res.data;
}