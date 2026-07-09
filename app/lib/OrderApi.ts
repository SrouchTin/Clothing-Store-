import api from './axios';
import type { Order } from '../types/order';

export interface CheckoutPayload {
  address_id: number;
  payment_method: 'COD' | 'KHQR' | 'ABA';
  note?: string;
}

export async function fetchOrders(): Promise<Order[]> {
  const res = await api.get('/Orders');
  return res.data.data ?? res.data ?? [];
}

export async function fetchOrder(id: number): Promise<Order> {
  const res = await api.get(`/Orders/${id}`);
  return res.data.data ?? res.data;
}

export async function checkout(payload: CheckoutPayload): Promise<any> {
  const res = await api.post('/Checkout', payload);
  return res.data;
}

export async function cancelOrder(id: number): Promise<void> {
  await api.post(`/Orders/${id}/Cancel`);
}