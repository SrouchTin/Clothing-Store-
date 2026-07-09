// ─── NTTI Shop — Review API ───────────────────────────────────────────────────
// GET    /Admin/Reviews         ← all reviews (admin)
// DELETE /Admin/Reviews/{id}    ← delete review (admin)
import api from '@/app/lib/axios';
import type { Review } from './types';

export async function fetchAdminReviews(): Promise<Review[]> {
  const res = await api.get('/Admin/Reviews');
  const reviews: Review[] = res.data;

  // Debug: log first review's product images to see exact URL format
  if (reviews.length > 0 && reviews[0].product?.images?.length) {
    console.log('[ReviewApi] sample image_url:', reviews[0].product.images[0].image_url);
  }

  return reviews;
}

export async function deleteReview(id: number): Promise<void> {
  await api.delete(`/Admin/Reviews/${id}`);
}