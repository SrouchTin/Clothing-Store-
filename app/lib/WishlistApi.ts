import api from './axios';
import type { WishlistItem } from '../types/product';

export async function fetchWishlist(): Promise<WishlistItem[]> {
  const res = await api.get('/Wishlist');
  return res.data.data ?? res.data ?? [];
}

export async function toggleWishlist(productId: number): Promise<{ wishlisted: boolean; message: string }> {
  const res = await api.post(`/Wishlist/${productId}`);
  return res.data;
}   