import api from './axios';
import type { Review } from '../types/review';

export async function fetchProductReviews(productId: number): Promise<Review[]> {
  const res = await api.get(`/Products/${productId}/Reviews`);
  return res.data.data ?? res.data ?? [];
}

export async function submitReview(productId: number, payload: { rating: number; comment?: string }): Promise<Review> {
  const res = await api.post(`/Products/${productId}/Reviews`, payload);
  return res.data.review ?? res.data;
}

export async function deleteReview(reviewId: number): Promise<void> {
  await api.delete(`/Reviews/${reviewId}`);
}