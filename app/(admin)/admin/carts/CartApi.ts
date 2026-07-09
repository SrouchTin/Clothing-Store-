// ─── NTTI Shop — Cart API ─────────────────────────────────────────────────────
// GET    /Cart              ← current user's cart
// POST   /Cart/Add          ← add item
// PUT    /Cart/Update/{id}  ← update quantity
// DELETE /Cart/Remove/{id}  ← remove item
// NOTE: No GET /Admin/Carts — admin monitors via individual customer carts
import api from '@/app/lib/axios';
import type { Cart } from './types';

export async function fetchCart(): Promise<Cart> {
  const res = await api.get('/Cart');
  return res.data;
}

export async function addToCart(payload: {
  product_variant_id: number;
  quantity: number;
}): Promise<Cart> {
  const res = await api.post('/Cart/Add', payload);
  return res.data;
}

export async function updateCartItem(itemId: number, quantity: number): Promise<Cart> {
  const res = await api.put(`/Cart/Update/${itemId}`, { quantity });
  return res.data;
}

export async function removeCartItem(itemId: number): Promise<Cart> {
  const res = await api.delete(`/Cart/Remove/${itemId}`);
  return res.data;
}