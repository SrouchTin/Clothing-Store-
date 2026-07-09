import api from './axios';

export async function fetchOrderPayment(orderId: number): Promise<any> {
  const res = await api.get(`/Payments/Order/${orderId}`);
  return res.data.data ?? res.data;
}