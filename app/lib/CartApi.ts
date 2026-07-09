import api from './axios';
import type { Cart } from '../types/cart';

export async function fetchCart(): Promise<Cart> {
  const res = await api.get('/Cart');
  return res.data.data ?? res.data;
}

export async function addToCart(productVariantId: number, quantity: number): Promise<void> {
  await api.post('/Cart/Add', { product_variant_id: productVariantId, quantity });
}

export async function updateCartItem(itemId: number, quantity: number): Promise<void> {
  await api.put(`/Cart/Update/${itemId}`, { quantity });
}

export async function removeCartItem(itemId: number): Promise<void> {
  await api.delete(`/Cart/Remove/${itemId}`);
}